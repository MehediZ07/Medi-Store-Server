import { Router } from 'express';
import { ok, okPage, route } from '../../lib/http';
import { readPage } from '../../lib/pagination';
import { authenticate, authorize, currentUser, guardDemo } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { profileSchema } from '../auth/auth.schema';
import { updateProfile } from '../auth/auth.service';
import { orderStatusSchema } from '../order/order.schema';
import { createMedicineSchema, updateMedicineSchema } from './seller.schema';
import * as seller from './seller.service';

export const sellerRouter = Router();
sellerRouter.use(authenticate, authorize('SELLER'), guardDemo);

sellerRouter.get('/dashboard', route(async (req, res) => {
  ok(res, 'Your dashboard', await seller.getDashboard(currentUser(req).id));
}));

sellerRouter.get('/medicines', route(async (req, res) => {
  const page = readPage(req.query, ['createdAt', 'name', 'price', 'stock']);
  okPage(res, 'Your medicines', await seller.listMedicines(currentUser(req).id, page));
}));

sellerRouter.post('/medicines', validate(createMedicineSchema), route(async (req, res) => {
  ok(res, 'The medicine is in the shop.', await seller.addMedicine(currentUser(req).id, req.body), 201);
}));

sellerRouter.put('/medicines/:id', validate(updateMedicineSchema), route(async (req, res) => {
  ok(res, 'The medicine is saved.', await seller.updateMedicine(req.params.id, currentUser(req).id, req.body));
}));

sellerRouter.delete('/medicines/:id', route(async (req, res) => {
  const result = await seller.removeMedicine(req.params.id, currentUser(req).id);
  ok(res, result === 'deleted' ? 'The medicine is deleted.' : 'This medicine has orders, so it only left the shop.', { result });
}));

sellerRouter.get('/orders', route(async (req, res) => {
  const page = readPage(req.query, ['createdAt', 'totalAmount', 'status']);
  okPage(res, 'Your orders', await seller.listOrders(currentUser(req).id, page));
}));

sellerRouter.patch('/orders/:id/status', validate(orderStatusSchema), route(async (req, res) => {
  ok(res, 'The order is updated.', await seller.moveOrder(req.params.id, currentUser(req).id, req.body.status));
}));

sellerRouter.get('/profile', route(async (req, res) => {
  ok(res, 'Your profile', await seller.getProfile(currentUser(req).id));
}));

sellerRouter.put('/profile', validate(profileSchema), route(async (req, res) => {
  ok(res, 'Your profile is saved.', await updateProfile(currentUser(req).id, req.body));
}));
