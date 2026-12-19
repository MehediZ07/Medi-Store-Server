import { z } from 'zod';

// Pictures are addresses: a web address, or a path on the shop's own website.
const image = z
  .union([z.string().url().regex(/^https?:/).max(500), z.string().regex(/^\/[\w\-./]+$/).max(200), z.literal('')])
  .nullish()
  .transform((value) => (value === undefined ? undefined : value || null));

export const createMedicineSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name.').max(120),
  description: z.string().trim().max(2000).optional(),
  price: z.number().positive('Enter a price.').max(10_000).transform((value) => Math.round(value * 100) / 100),
  stock: z.number().int().min(0).max(100_000),
  image,
  categoryId: z.string().min(1, 'Choose a category.'),
});

export const updateMedicineSchema = createMedicineSchema
  .extend({ status: z.enum(['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK']), isActive: z.boolean() })
  .partial();

export type CreateMedicineInput = z.infer<typeof createMedicineSchema>;
export type UpdateMedicineInput = z.infer<typeof updateMedicineSchema>;
