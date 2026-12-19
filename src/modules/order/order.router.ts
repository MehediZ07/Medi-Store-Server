import { Router } from 'express';
import { ok, okPage, route } from '../../lib/http';
import { readPage } from '../../lib/pagination';
import { authenticate, currentUser, guardDemo } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { createOrderSchema } from './order.schema';
import * as orders from './order.service';

export const orderRouter = Router();
orderRouter.use(authenticate, guardDemo);

orderRouter.post('/', validate(createOrderSchema), route(async (req, res) => {
  const { order, parcels } = await orders.createOrder(currentUser(req).id, req.body);
  ok(res, parcels === 1 ? 'Your order is placed.' : `Your order is placed and comes in ${parcels} parcels.`, order, 201);
}));

orderRouter.get('/', route(async (req, res) => {
  const page = readPage(req.query, ['createdAt', 'totalAmount', 'status']);
  okPage(res, 'Your orders', await orders.listOrders(currentUser(req).id, page));
}));

orderRouter.get('/:id', route(async (req, res) => {
  ok(res, 'One order', await orders.getOrder(req.params.id, currentUser(req).id));
}));

orderRouter.patch('/:id/cancel', route(async (req, res) => {
  ok(res, 'Your order is cancelled.', await orders.cancelOrder(req.params.id, currentUser(req).id));
}));
