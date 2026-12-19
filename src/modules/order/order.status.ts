import type { OrderStatus, Prisma } from '@prisma/client';

// A parcel only moves forward, and can be called off until it is on its way.
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export const canMove = (from: OrderStatus, to: OrderStatus) => NEXT[from].includes(to);

/** The state of a whole order, read from the parts its sellers send. */
export function combine(parts: OrderStatus[]): OrderStatus {
  const active = parts.filter((status) => status !== 'CANCELLED');
  if (!active.length) return 'CANCELLED';
  if (active.every((status) => status === 'DELIVERED')) return 'DELIVERED';
  if (active.every((status) => status === 'SHIPPED' || status === 'DELIVERED')) return 'SHIPPED';
  return active.some((status) => status !== 'PLACED') ? 'PROCESSING' : 'PLACED';
}

/** Puts the medicines of a cancelled part back on the shelf. */
export async function restock(tx: Prisma.TransactionClient, orderId: string) {
  const items = await tx.orderItem.findMany({ where: { orderId }, select: { medicineId: true, quantity: true } });
  for (const { medicineId, quantity } of items) {
    await tx.medicine.update({ where: { id: medicineId }, data: { stock: { increment: quantity } } });
  }
}

/** Brings the order the customer sees in line with its parts. */
export async function refreshParent(tx: Prisma.TransactionClient, parentOrderId: string) {
  const parts = await tx.order.findMany({ where: { parentOrderId }, select: { status: true } });
  if (!parts.length) return;
  await tx.order.update({ where: { id: parentOrderId }, data: { status: combine(parts.map((part) => part.status)) } });
}
