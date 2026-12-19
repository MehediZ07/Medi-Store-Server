import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { HttpError } from '../lib/http';

/** Replaces the body by what the schema lets through; unknown fields are dropped. */
export const validate = (schema: ZodTypeAny) => (req: Request, _res: Response, next: NextFunction) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const { path, message } = result.error.issues[0];
    return next(new HttpError(400, path.length ? `${path.join('.')}: ${message}` : message));
  }
  req.body = result.data;
  next();
};
