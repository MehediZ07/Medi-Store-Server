import { Router } from 'express';
import { ok, route } from '../../lib/http';
import { authenticate, authorize, currentUser, guardDemo } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { createReviewSchema, updateReviewSchema } from './review.schema';
import * as reviews from './review.service';

export const reviewRouter = Router();
const customer = [authenticate, authorize('CUSTOMER'), guardDemo];

reviewRouter.get('/medicine/:medicineId', route(async (req, res) => {
  ok(res, 'Reviews of this medicine', await reviews.listReviews(req.params.medicineId));
}));

reviewRouter.get('/allowed/:medicineId', authenticate, route(async (req, res) => {
  ok(res, 'May this customer review?', await reviews.canReview(currentUser(req).id, req.params.medicineId));
}));

reviewRouter.get('/:id', route(async (req, res) => {
  ok(res, 'One review', await reviews.getReview(req.params.id));
}));

reviewRouter.post('/', customer, validate(createReviewSchema), route(async (req, res) => {
  ok(res, 'Thank you for your review.', await reviews.createReview(currentUser(req).id, req.body), 201);
}));

reviewRouter.put('/:id', customer, validate(updateReviewSchema), route(async (req, res) => {
  ok(res, 'Your review is saved.', await reviews.updateReview(req.params.id, currentUser(req).id, req.body));
}));

reviewRouter.delete('/:id', customer, route(async (req, res) => {
  await reviews.deleteReview(req.params.id, currentUser(req).id);
  ok(res, 'Your review is deleted.');
}));
