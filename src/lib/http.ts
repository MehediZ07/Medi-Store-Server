import type { NextFunction, Request, Response } from 'express';
import type { Page } from './pagination';

/** An error whose message is meant for the person using the API. */
export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

type Handler = (req: Request, res: Response) => Promise<unknown>;

/** Passes a rejected promise on to the error handler. */
export const route = (handler: Handler) => (req: Request, res: Response, next: NextFunction) => {
  handler(req, res).catch(next);
};

export const ok = (res: Response, message: string, data?: unknown, status = 200) =>
  res.status(status).json({ success: true, message, ...(data !== undefined && { data }) });

export const okPage = <T>(res: Response, message: string, page: Page<T>) =>
  res.json({ success: true, message, ...page });
