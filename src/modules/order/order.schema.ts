import { z } from 'zod';
import { MAX_QUANTITY_PER_ITEM } from '../../config/shop';

const line = (name: string, max = 120) => z.string().trim().min(1, `Enter ${name}.`).max(max);

// Prices and totals sent by a browser are ignored: the server works them out.
export const createOrderSchema = z.object({
  items: z
    .array(z.object({
      medicineId: z.string().min(1),
      quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_ITEM, `At most ${MAX_QUANTITY_PER_ITEM} of one medicine.`),
    }))
    .min(1, 'Your cart is empty.')
    .max(50),
  shippingAddress: z.object({
    fullName: line('your name'),
    address: line('your address', 200),
    city: line('your city'),
    zipCode: line('your postcode', 20),
    phone: line('a phone number', 30),
  }),
});

export const orderStatusSchema = z.object({
  status: z.enum(['PLACED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
