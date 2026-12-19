import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid e-mail address.');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80),
  email,
  password: z.string().min(6, 'Use at least 6 characters.').max(72),
  // Administrators are never made through the public form.
  role: z.preprocess(
    (value) => (typeof value === 'string' ? value.toUpperCase() : value),
    z.enum(['CUSTOMER', 'SELLER']).default('CUSTOMER'),
  ),
});

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password.') });

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80).optional(),
  image: z.union([z.string().url('Enter a web address.').regex(/^https?:/).max(500), z.literal('')]).nullish(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
