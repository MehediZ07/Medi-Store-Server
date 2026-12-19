import { z } from 'zod';

const description = z.string().trim().max(300).optional();

export const createCategorySchema = z.object({ name: z.string().trim().min(2, 'Enter a name.').max(60), description });
export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
