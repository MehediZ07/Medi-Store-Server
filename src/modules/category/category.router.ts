import { Router } from 'express';
import { ok, route } from '../../lib/http';
import { authenticate, authorize, guardDemo } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { createCategorySchema, updateCategorySchema } from './category.schema';
import * as categories from './category.service';

export const categoryRouter = Router();
const admin = [authenticate, authorize('ADMIN'), guardDemo];

categoryRouter.get('/', route(async (_req, res) => {
  ok(res, 'All categories', await categories.listCategories());
}));

categoryRouter.get('/:id', route(async (req, res) => {
  ok(res, 'One category', await categories.getCategory(req.params.id));
}));

categoryRouter.post('/', admin, validate(createCategorySchema), route(async (req, res) => {
  ok(res, 'The category is added.', await categories.createCategory(req.body), 201);
}));

categoryRouter.put('/:id', admin, validate(updateCategorySchema), route(async (req, res) => {
  ok(res, 'The category is saved.', await categories.updateCategory(req.params.id, req.body));
}));

categoryRouter.delete('/:id', admin, route(async (req, res) => {
  await categories.deleteCategory(req.params.id);
  ok(res, 'The category is deleted.');
}));
