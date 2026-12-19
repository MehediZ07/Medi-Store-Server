import type { Prisma, UserRole, UserStatus } from '@prisma/client';
import { HttpError } from '../../lib/http';
import { type PageRequest, toPage } from '../../lib/pagination';
import { prisma } from '../../lib/prisma';
import { getSales } from '../../lib/sales';

const person = { select: { id: true, name: true, email: true } };
const items = { include: { medicine: { select: { id: true, name: true, image: true, price: true, seller: person } } } };

// One order is one purchase; its parcels are never counted as further orders.
const purchases = { parentOrderId: null } satisfies Prisma.OrderWhereInput;

export async function listUsers(page: PageRequest, filter: { search?: string; role?: UserRole }) {
  const where: Prisma.UserWhereInput = { role: filter.role };
  if (filter.search) {
    where.OR = [
      { name: { contains: filter.search, mode: 'insensitive' } },
      { email: { contains: filter.search, mode: 'insensitive' } },
    ];
  }
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where, skip: page.skip, take: page.limit, orderBy: page.orderBy,
      include: { _count: { select: { medicines: true, orders: { where: purchases }, reviews: true } } },
    }),
    prisma.user.count({ where }),
  ]);
  return toPage(users, total, page);
}

export async function setUserStatus(adminId: string, id: string, status: UserStatus) {
  if (id === adminId) throw new HttpError(409, 'You cannot change your own access.');
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.update({ where: { id }, data: { status } });
    // Somebody who loses access is signed out everywhere at once.
    if (status !== 'ACTIVE') await tx.session.deleteMany({ where: { userId: id } });
    return user;
  });
}

export async function listOrders(page: PageRequest) {
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: purchases, skip: page.skip, take: page.limit, orderBy: page.orderBy,
      include: { customer: person, orderItems: items, childOrders: { include: { seller: person, orderItems: items } } },
    }),
    prisma.order.count({ where: purchases }),
  ]);
  return toPage(orders, total, page);
}

export async function getDashboard() {
  const [totalUsers, totalSellers, totalCustomers, totalMedicines, totalOrders, totalReviews, byStatus, recentOrders, sales] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'SELLER' } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.medicine.count(),
      prisma.order.count({ where: purchases }),
      prisma.review.count(),
      prisma.order.groupBy({ by: ['status'], where: purchases, _count: { _all: true } }),
      prisma.order.findMany({ where: purchases, take: 5, orderBy: { createdAt: 'desc' }, include: { customer: person } }),
      getSales(),
    ]);
  const ordersByStatus = byStatus.map(({ status, _count }) => ({ status, count: _count._all }));
  return { totalUsers, totalSellers, totalCustomers, totalMedicines, totalOrders, totalReviews, ordersByStatus, recentOrders, ...sales };
}
