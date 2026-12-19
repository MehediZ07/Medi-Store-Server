import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../lib/http';

export const notFound = (req: Request, _res: Response, next: NextFunction) =>
  next(new HttpError(404, `There is nothing at ${req.method} ${req.path}.`));

function explain(error: unknown): HttpError | null {
  if (error instanceof HttpError) return error;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') return new HttpError(409, 'This already exists.');
    if (error.code === 'P2003') return new HttpError(409, 'Something else still depends on this.');
    if (error.code === 'P2025') return new HttpError(404, 'Not found.');
  }
  // A body that is not JSON, or too large.
  const status = (error as { status?: number } | null)?.status;
  if (status === 400) return new HttpError(400, 'The request could not be read.');
  if (status === 413) return new HttpError(413, 'The request is too large.');
  return null;
}

// Express recognises an error handler by its four parameters.
export const errorHandler = (error: unknown, req: Request, res: Response, _next: NextFunction) => {
  const known = explain(error);
  if (!known) console.error(`${req.method} ${req.path}`, error);
  res.status(known?.status ?? 500).json({ success: false, message: known?.message ?? 'Something went wrong. Please try again.' });
};
