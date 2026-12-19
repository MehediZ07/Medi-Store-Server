import { Router } from 'express';
import { ok, route } from '../../lib/http';
import { authenticate, currentUser, guardDemo } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { loginSchema, profileSchema, registerSchema } from './auth.schema';
import * as auth from './auth.service';

export const authRouter = Router();

authRouter.post('/register', validate(registerSchema), route(async (req, res) => {
  ok(res, 'Your account is ready.', await auth.register(req.body), 201);
}));

authRouter.post('/login', validate(loginSchema), route(async (req, res) => {
  ok(res, 'You are signed in.', await auth.login(req.body));
}));

authRouter.post('/sign-out', authenticate, route(async (req, res) => {
  await auth.logout(currentUser(req).token);
  ok(res, 'You are signed out.');
}));

authRouter.get('/me', authenticate, route(async (req, res) => {
  ok(res, 'Your account', await auth.getAccount(currentUser(req).id));
}));

authRouter.patch('/profile', authenticate, guardDemo, validate(profileSchema), route(async (req, res) => {
  ok(res, 'Your profile is saved.', await auth.updateProfile(currentUser(req).id, req.body));
}));
