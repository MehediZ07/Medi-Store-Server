import { z } from 'zod';

const rating = z.number().int().min(1, 'Give 1 to 5 stars.').max(5, 'Give 1 to 5 stars.');
const comment = z.string().trim().max(1000).optional();

export const createReviewSchema = z.object({ medicineId: z.string().min(1), rating, comment });
export const updateReviewSchema = z.object({ rating: rating.optional(), comment });

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;
