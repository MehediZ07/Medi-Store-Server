import type { OrderStatus } from '@prisma/client';
import { HttpError } from '../../lib/http';
import { type PageRequest, toPage } from '../../lib/pagination';
import { prisma } from '../../lib/prisma';
import { getSales } from '../../lib/sales';
import { canMove, refreshParent, restock } from '../order/order.status';
import type { CreateMedicineInput, UpdateMedicineInput } from './seller.schema';

const LOW_STOCK = 10;
const customer = { select: { id: true, name: true, email: true } };
const product = { category: { select: { id: true, name: true } }, _count: { select: { reviews: true, orderItems: true } } };

const ownOrders = (sellerId: string) => ({ orderItems: { some: { medicine: { sellerId } } } });
const ownItems = (sellerId: string) => ({
  where: { medicine: { sellerId } },
  include: { medicine: { select: { id: true, name: true, image: true, price: true } } },
});

// --- Medicines ---

export const addMedicine = (sellerId: string, data: CreateMedicineInput) =>
  prisma.medicine.create({ data: { ...data, sellerId }, include: product });

export function updateMedicine(id: string, sellerId: string, { isActive, ...data }: UpdateMedicineInput) {
  const status = data.status ?? (isActive === undefined ? undefined : isActive ? 'ACTIVE' : 'INACTIVE');
  return prisma.medicine.update({ where: { id, sellerId }, data: { ...data, status }, include: product });
}

/** A medicine that was ever ordered stays in the books and only leaves the shop. */
export async function removeMedicine(id: string, sellerId: string): Promise<'deleted' | 'hidden'> {
  const medicine = await prisma.medicine.findFirst({ where: { id, sellerId }, include: product });
  if (!medicine) throw new HttpError(404, 'This medicine does not exist.');
  if (medicine._count.orderItems) {
    await prisma.medicine.update({ where: { id }, data: { status: 'INACTIVE' } });
    return 'hidden';
  }
  await prisma.medicine.delete({ where: { id } });
  return 'deleted';
}

export async function listMedicines(sellerId: string, page: PageRequest) {
  const [medicines, total] = await Promise.all([
    prisma.medicine.findMany({ where: { sellerId }, skip: page.skip, take: page.limit, orderBy: page.orderBy, include: product }),
    prisma.medicine.count({ where: { sellerId } }),
  ]);
  return toPage(medicines.map((medicine) => ({ ...medicine, isActive: medicine.status === 'ACTIVE' })), total, page);
}

// --- Orders ---

export async function listOrders(sellerId: string, page: PageRequest) {
  const where = ownOrders(sellerId);
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where, skip: page.skip, take: page.limit, orderBy: page.orderBy,
      include: { customer, orderItems: ownItems(sellerId) },
    }),
    prisma.order.count({ where }),
  ]);
  return toPage(orders, total, page);
}

export async function moveOrder(id: string, sellerId: string, status: OrderStatus) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id, ...ownOrders(sellerId) },
      select: { status: true, parentOrderId: true },
    });
    if (!order) throw new HttpError(404, 'This order does not exist.');
    if (!canMove(order.status, status)) {
      throw new HttpError(409, `An order that is ${order.status.toLowerCase()} cannot become ${status.toLowerCase()}.`);
    }
    // The old state is part of the condition, so two clicks cannot both count.
    const { count } = await tx.order.updateMany({ where: { id, status: order.status }, data: { status } });
    if (!count) throw new HttpError(409, 'This order has just been changed. Please reload.');
    if (status === 'CANCELLED') await restock(tx, id);
    if (order.parentOrderId) await refreshParent(tx, order.parentOrderId);
    return tx.order.findUniqueOrThrow({ where: { id }, include: { customer, orderItems: ownItems(sellerId) } });
  }, { timeout: 20_000 });
}

// --- Dashboard and profile ---

export async function getDashboard(sellerId: string) {
  const own = ownOrders(sellerId);
  const [totalMedicines, activeMedicines, lowStock, totalOrders, pendingOrders, recentOrders, sales] = await Promise.all([
    prisma.medicine.count({ where: { sellerId } }),
    prisma.medicine.count({ where: { sellerId, status: 'ACTIVE' } }),
    prisma.medicine.findMany({
      where: { sellerId, status: 'ACTIVE', stock: { lte: LOW_STOCK } },
      orderBy: { stock: 'asc' },
      take: 5,
      select: { id: true, name: true, stock: true, image: true },
    }),
    prisma.order.count({ where: own }),
    prisma.order.count({ where: { ...own, status: 'PLACED' } }),
    prisma.order.findMany({
      where: own, take: 5, orderBy: { createdAt: 'desc' },
      include: { customer, orderItems: ownItems(sellerId) },
    }),
    getSales(sellerId),
  ]);
  return { totalMedicines, activeMedicines, lowStock, totalOrders, pendingOrders, recentOrders, ...sales };
}

export const getProfile = (id: string) =>
  prisma.user.findUniqueOrThrow({
    where: { id },
    select: {
      id: true, name: true, email: true, image: true, role: true, status: true, createdAt: true,
      _count: { select: { medicines: true, sellerOrders: true } },
    },
  });
