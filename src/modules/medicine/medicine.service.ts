import type { Prisma } from '@prisma/client';
import type { Request } from 'express';
import { HttpError } from '../../lib/http';
import { type PageRequest, readPage, toPage } from '../../lib/pagination';
import { prisma } from '../../lib/prisma';

const SORTABLE = ['createdAt', 'name', 'price', 'stock'] as const;
const seller = { select: { id: true, name: true } };

const number = (value: unknown) => {
  const parsed = Number(value);
  return value !== undefined && value !== '' && Number.isFinite(parsed) ? parsed : undefined;
};

/** What visitors may ask for: words, categories, a price range and what is in stock. */
export function readMedicineQuery(query: Request['query']): { where: Prisma.MedicineWhereInput; page: PageRequest } {
  const where: Prisma.MedicineWhereInput = { status: 'ACTIVE' };

  const words = typeof query.search === 'string' ? query.search.trim().slice(0, 80) : '';
  if (words) {
    where.OR = [
      { name: { contains: words, mode: 'insensitive' } },
      { description: { contains: words, mode: 'insensitive' } },
    ];
  }
  const categories = typeof query.categories === 'string' ? query.categories.split(',').filter(Boolean) : [];
  if (categories.length) where.categoryId = { in: categories };

  const from = number(query.minPrice);
  const to = number(query.maxPrice);
  if (from !== undefined || to !== undefined) where.price = { gte: from, lte: to };
  if (query.inStock === 'true') where.stock = { gt: 0 };

  return { where, page: readPage(query, SORTABLE) };
}

export async function listMedicines({ where, page }: ReturnType<typeof readMedicineQuery>) {
  const [medicines, total] = await Promise.all([
    prisma.medicine.findMany({
      where,
      skip: page.skip,
      take: page.limit,
      orderBy: [page.orderBy, { id: 'asc' }],
      include: { seller, category: true, _count: { select: { reviews: true } } },
    }),
    prisma.medicine.count({ where }),
  ]);
  const ratings = await prisma.review.groupBy({
    by: ['medicineId'],
    where: { medicineId: { in: medicines.map((medicine) => medicine.id) } },
    _avg: { rating: true },
  });
  const average = new Map(ratings.map((rating) => [rating.medicineId, rating._avg.rating ?? 0]));
  return toPage(medicines.map((medicine) => ({ ...medicine, averageRating: average.get(medicine.id) ?? 0 })), total, page);
}

export async function getMedicine(id: string) {
  const medicine = await prisma.medicine.findUnique({
    where: { id },
    include: {
      seller,
      category: true,
      _count: { select: { reviews: true } },
      reviews: { orderBy: { createdAt: 'desc' }, include: { customer: { select: { id: true, name: true, image: true } } } },
    },
  });
  if (!medicine) throw new HttpError(404, 'This medicine does not exist.');
  const { reviews } = medicine;
  const averageRating = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  return { ...medicine, averageRating };
}
