import type { Prisma } from '@prisma/client';
import { SHIPPING_FEE } from '../../config/shop';
import { HttpError } from '../../lib/http';
import { type PageRequest, toPage } from '../../lib/pagination';
import { prisma } from '../../lib/prisma';
import type { CreateOrderInput } from './order.schema';
import { restock } from './order.status';

const items = { include: { medicine: { select: { id: true, name: true, image: true, price: true } } } };

// An order as its customer sees it: one parcel per seller. Orders from before
// the parcels were split carry their medicines directly.
const forCustomer = {
  id: true, status: true, totalAmount: true, createdAt: true,
  fullName: true, address: true, city: true, zipCode: true, phone: true,
  orderItems: items,
  childOrders: { orderBy: { createdAt: 'asc' }, include: { seller: { select: { id: true, name: true } }, orderItems: items } },
} satisfies Prisma.OrderSelect;

const cents = (value: number) => Math.round(value * 100) / 100;

export async function createOrder(customerId: string, { items: wanted, shippingAddress }: CreateOrderInput) {
  const quantities = new Map<string, number>();
  for (const { medicineId, quantity } of wanted) {
    quantities.set(medicineId, (quantities.get(medicineId) ?? 0) + quantity);
  }

  return prisma.$transaction(async (tx) => {
    const medicines = await tx.medicine.findMany({ where: { id: { in: [...quantities.keys()] }, status: 'ACTIVE' } });
    if (medicines.length !== quantities.size) throw new HttpError(409, 'One of the medicines in your cart is no longer sold.');

    // Checking the stock and taking it are one step, so two customers can
    // never buy the last pack.
    for (const medicine of medicines) {
      const quantity = quantities.get(medicine.id)!;
      const { count } = await tx.medicine.updateMany({
        where: { id: medicine.id, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (!count) throw new HttpError(409, `There are not enough packs of ${medicine.name} left.`);
    }

    const bySeller = new Map<string, typeof medicines>();
    for (const medicine of medicines) bySeller.set(medicine.sellerId, [...(bySeller.get(medicine.sellerId) ?? []), medicine]);
    const worth = (list: typeof medicines) =>
      list.reduce((total, medicine) => total + medicine.price * quantities.get(medicine.id)!, 0);

    const order = await tx.order.create({
      data: { customerId, ...shippingAddress, totalAmount: cents(worth(medicines) + SHIPPING_FEE) },
    });
    for (const [sellerId, list] of bySeller) {
      await tx.order.create({
        data: {
          customerId, sellerId, parentOrderId: order.id, ...shippingAddress, totalAmount: cents(worth(list)),
          orderItems: {
            create: list.map(({ id, price }) => ({ medicineId: id, quantity: quantities.get(id)!, price })),
          },
        },
      });
    }
    return { parcels: bySeller.size, order: await tx.order.findUniqueOrThrow({ where: { id: order.id }, select: forCustomer }) };
  }, { timeout: 20_000 });
}

export async function listOrders(customerId: string, page: PageRequest) {
  const where = { customerId, parentOrderId: null };
  const [orders, total] = await Promise.all([
    prisma.order.findMany({ where, skip: page.skip, take: page.limit, orderBy: page.orderBy, select: forCustomer }),
    prisma.order.count({ where }),
  ]);
  return toPage(orders, total, page);
}

export async function getOrder(id: string, customerId: string) {
  const order = await prisma.order.findFirst({ where: { id, customerId, parentOrderId: null }, select: forCustomer });
  if (!order) throw new HttpError(404, 'This order does not exist.');
  return order;
}

/** A customer can call off an order until the first seller starts packing. */
export async function cancelOrder(id: string, customerId: string) {
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id, customerId, parentOrderId: null, status: 'PLACED' },
      data: { status: 'CANCELLED' },
    });
    if (!count) throw new HttpError(409, 'This order can no longer be cancelled.');

    const parts = await tx.order.findMany({ where: { parentOrderId: id, status: 'PLACED' }, select: { id: true } });
    await tx.order.updateMany({ where: { id: { in: parts.map((part) => part.id) } }, data: { status: 'CANCELLED' } });
    for (const part of [{ id }, ...parts]) await restock(tx, part.id);
  }, { timeout: 20_000 });
  return getOrder(id, customerId);
}
