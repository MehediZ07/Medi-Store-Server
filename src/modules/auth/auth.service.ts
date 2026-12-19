import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { SESSION_HOURS } from '../../config/shop';
import { HttpError } from '../../lib/http';
import { prisma } from '../../lib/prisma';
import type { LoginInput, ProfileInput, RegisterInput } from './auth.schema';

const CREDENTIAL = 'credential';
const account = {
  id: true, name: true, email: true, role: true, status: true, emailVerified: true, image: true, createdAt: true,
} as const;

export async function register({ name, email, password, role }: RegisterInput) {
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    throw new HttpError(409, 'There is already an account with this e-mail address.');
  }
  const id = randomUUID();
  return prisma.user.create({
    data: {
      id, name, email, role,
      accounts: { create: { accountId: id, providerId: CREDENTIAL, password: await bcrypt.hash(password, 10) } },
    },
    select: account,
  });
}

export async function login({ email, password }: LoginInput) {
  const found = await prisma.user.findUnique({
    where: { email },
    select: { ...account, accounts: { where: { providerId: CREDENTIAL }, select: { password: true } } },
  });
  const hash = found?.accounts[0]?.password;
  // The same answer for an unknown address and a wrong password.
  if (!found || !hash || !(await bcrypt.compare(password, hash))) {
    throw new HttpError(401, 'The e-mail address or the password is wrong.');
  }
  if (found.status !== 'ACTIVE') throw new HttpError(403, 'This account is suspended.');

  const { accounts: _accounts, ...user } = found;
  const token = jwt.sign({ id: user.id, role: user.role, jti: randomUUID() }, env.jwtSecret, { expiresIn: `${SESSION_HOURS}h` });
  await prisma.$transaction([
    prisma.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } }),
    prisma.session.create({
      data: { token, userId: user.id, expiresAt: new Date(Date.now() + SESSION_HOURS * 3_600_000) },
    }),
  ]);
  return { token, user };
}

export const logout = (token: string) => prisma.session.deleteMany({ where: { token } });

export const getAccount = (id: string) => prisma.user.findUniqueOrThrow({ where: { id }, select: account });

export const updateProfile = (id: string, { name, image }: ProfileInput) =>
  prisma.user.update({ where: { id }, data: { name, image: image === '' ? null : image }, select: account });
