import { HttpError } from '../../lib/http';
import { prisma } from '../../lib/prisma';
import type { CreateReviewInput, UpdateReviewInput } from './review.schema';

const author = { customer: { select: { id: true, name: true, image: true } } };
const about = { ...author, medicine: { select: { id: true, name: true } } };

/** Only somebody who received a medicine can review it, and only once. */
export async function canReview(customerId: string, medicineId: string) {
  const [received, written] = await Promise.all([
    prisma.orderItem.findFirst({ where: { medicineId, order: { customerId, status: 'DELIVERED' } }, select: { id: true } }),
    prisma.review.findUnique({ where: { customerId_medicineId: { customerId, medicineId } }, select: { id: true } }),
  ]);
  return { canReview: Boolean(received) && !written, received: Boolean(received), reviewId: written?.id ?? null };
}

export async function createReview(customerId: string, data: CreateReviewInput) {
  const { received, reviewId } = await canReview(customerId, data.medicineId);
  if (reviewId) throw new HttpError(409, 'You have already reviewed this medicine.');
  if (!received) throw new HttpError(403, 'You can review a medicine once it has been delivered to you.');
  return prisma.review.create({ data: { ...data, customerId }, include: about });
}

export const listReviews = (medicineId: string) =>
  prisma.review.findMany({ where: { medicineId }, include: author, orderBy: { createdAt: 'desc' } });

export async function getReview(id: string) {
  const review = await prisma.review.findUnique({ where: { id }, include: about });
  if (!review) throw new HttpError(404, 'This review does not exist.');
  return review;
}

export const updateReview = (id: string, customerId: string, data: UpdateReviewInput) =>
  prisma.review.update({ where: { id, customerId }, data, include: author });

export const deleteReview = (id: string, customerId: string) => prisma.review.delete({ where: { id, customerId } });
