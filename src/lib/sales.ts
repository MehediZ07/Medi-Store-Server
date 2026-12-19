import { Prisma } from '@prisma/client';
import { prisma } from './prisma';

const DAYS = 30;

/**
 * Money and best sellers, counted from what was really sold: the price paid
 * times the quantity, without cancelled orders. Pass a seller to count only
 * that seller's medicines.
 */
export async function getSales(sellerId?: string) {
  const own = sellerId ? Prisma.sql`AND m."sellerId" = ${sellerId}` : Prisma.empty;
  const since = new Date(Date.now() - (DAYS - 1) * 86_400_000);
  since.setUTCHours(0, 0, 0, 0);

  const [totals, days, top] = await Promise.all([
    prisma.$queryRaw<{ revenue: number | null }[]>`
      SELECT SUM(i.price * i.quantity)::float AS revenue
      FROM order_items i JOIN orders o ON o.id = i."orderId" JOIN medicines m ON m.id = i."medicineId"
      WHERE o.status <> 'CANCELLED' ${own}`,
    prisma.$queryRaw<{ day: string; revenue: number; orders: number }[]>`
      SELECT to_char(o."createdAt", 'YYYY-MM-DD') AS day, SUM(i.price * i.quantity)::float AS revenue,
             COUNT(DISTINCT COALESCE(o."parentOrderId", o.id))::int AS orders
      FROM order_items i JOIN orders o ON o.id = i."orderId" JOIN medicines m ON m.id = i."medicineId"
      WHERE o.status <> 'CANCELLED' AND o."createdAt" >= ${since} ${own}
      GROUP BY 1`,
    prisma.$queryRaw<{ id: string; name: string; totalSold: number; revenue: number }[]>`
      SELECT m.id, m.name, SUM(i.quantity)::int AS "totalSold", SUM(i.price * i.quantity)::float AS revenue
      FROM order_items i JOIN orders o ON o.id = i."orderId" JOIN medicines m ON m.id = i."medicineId"
      WHERE o.status <> 'CANCELLED' ${own}
      GROUP BY m.id, m.name ORDER BY "totalSold" DESC, revenue DESC LIMIT 5`,
  ]);

  // Days without a sale are part of the picture too.
  const known = new Map(days.map((day) => [day.day, day]));
  const salesByDay = Array.from({ length: DAYS }, (_, index) => {
    const day = new Date(since.getTime() + index * 86_400_000).toISOString().slice(0, 10);
    return known.get(day) ?? { day, revenue: 0, orders: 0 };
  });

  return { totalRevenue: totals[0]?.revenue ?? 0, salesByDay, topSellingMedicines: top };
}
