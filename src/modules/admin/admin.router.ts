import { Router } from 'express';
import { z } from 'zod';
import { ok, okPage, route } from '../../lib/http';
import { readPage } from '../../lib/pagination';
import { authenticate, authorize, currentUser, guardDemo } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import * as admin from './admin.service';

export const adminRouter = Router();
adminRouter.use(authenticate, authorize('ADMIN'), guardDemo);

const ROLES = ['CUSTOMER', 'SELLER', 'ADMIN'] as const;
const USER_COLUMNS = ['createdAt', 'name', 'email', 'role', 'status'];
const userStatusSchema = z.object({ status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']) });

adminRouter.get('/dashboard', route(async (_req, res) => {
  ok(res, 'The shop at a glance', await admin.getDashboard());
}));

adminRouter.get('/users', route(async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 80) : undefined;
  const role = ROLES.find((name) => name === req.query.role);
  okPage(res, 'All accounts', await admin.listUsers(readPage(req.query, USER_COLUMNS), { search, role }));
}));

adminRouter.get('/sellers', route(async (req, res) => {
  okPage(res, 'All sellers', await admin.listUsers(readPage(req.query, USER_COLUMNS), { role: 'SELLER' }));
}));

adminRouter.patch('/users/:id', validate(userStatusSchema), route(async (req, res) => {
  ok(res, 'The account is updated.', await admin.setUserStatus(currentUser(req).id, req.params.id, req.body.status));
}));

adminRouter.get('/orders', route(async (req, res) => {
  okPage(res, 'All orders', await admin.listOrders(readPage(req.query, ['createdAt', 'totalAmount', 'status'])));
}));
