import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { HttpError, route } from '../lib/http';
import { prisma } from '../lib/prisma';

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  token: string;
}

const users = new WeakMap<Request, CurrentUser>();

/** The signed-in user. Only call it behind `authenticate`. */
export function currentUser(req: Request): CurrentUser {
  const user = users.get(req);
  if (!user) throw new HttpError(401, 'Please sign in first.');
  return user;
}

const bearer = (req: Request) => {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7) : null;
};

/** A token counts while its signature is valid and its session still exists. */
export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  route(async () => {
    const token = bearer(req);
    if (!token) throw new HttpError(401, 'Please sign in first.');
    try {
      jwt.verify(token, env.jwtSecret);
    } catch {
      throw new HttpError(401, 'Your session has ended. Please sign in again.');
    }
    const session = await prisma.session.findUnique({
      where: { token },
      select: { expiresAt: true, user: { select: { id: true, email: true, name: true, role: true, status: true } } },
    });
    if (!session || session.expiresAt < new Date() || session.user.status !== 'ACTIVE') {
      throw new HttpError(401, 'Your session has ended. Please sign in again.');
    }
    const { status: _status, ...user } = session.user;
    users.set(req, { ...user, token });
    next();
  })(req, res, next);
};

export const authorize = (...roles: UserRole[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!roles.includes(currentUser(req).role)) return next(new HttpError(403, 'Your account may not do this.'));
  next();
};

/** "john@email.com" becomes "j•••@email.com"; telephone numbers and streets are left out. */
const withoutContacts = (body: unknown) =>
  JSON.parse(JSON.stringify(body), (key, value) => {
    if (typeof value !== 'string') return value;
    if (key === 'email') return value.replace(/^(.).*(@.*)$/, '$1•••$2');
    return key === 'phone' || key === 'address' ? '•••' : value;
  });

/**
 * Everybody knows the passwords of the demo accounts. They must not change the
 * shop for others, nor show how to reach the people who registered.
 */
export const guardDemo = (req: Request, res: Response, next: NextFunction) => {
  if (!env.readOnlyAccounts.includes(currentUser(req).email.toLowerCase())) return next();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next(new HttpError(403, 'This demo account can look at everything but not change it.'));
  }
  const send = res.json.bind(res);
  res.json = (body) => send(withoutContacts(body));
  next();
};
