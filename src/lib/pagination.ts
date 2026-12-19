import type { Request } from 'express';

const MAX_LIMIT = 100;

export interface PageRequest {
  page: number;
  limit: number;
  skip: number;
  orderBy: Record<string, 'asc' | 'desc'>;
}

export interface Page<T> {
  data: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

const whole = (value: unknown, fallback: number, max: number) => {
  const number = Math.floor(Number(value));
  return Number.isFinite(number) && number >= 1 ? Math.min(number, max) : fallback;
};

/** Reads page, limit, sortBy and sortOrder; only the named columns can be sorted by. */
export function readPage(query: Request['query'], sortable: readonly string[]): PageRequest {
  const page = whole(query.page, 1, 100_000);
  const limit = whole(query.limit, 10, MAX_LIMIT);
  const sortBy = sortable.includes(String(query.sortBy)) ? String(query.sortBy) : 'createdAt';
  return { page, limit, skip: (page - 1) * limit, orderBy: { [sortBy]: query.sortOrder === 'asc' ? 'asc' : 'desc' } };
}

export function toPage<T>(data: T[], total: number, { page, limit }: PageRequest): Page<T> {
  const totalPages = Math.ceil(total / limit);
  return { data, pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 } };
}
