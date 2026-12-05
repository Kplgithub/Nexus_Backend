import { createHash } from 'node:crypto';
import type { Request } from 'express';
import { ErrorLog } from '../models/misc.models.js';
import { logger } from '../lib/logger.js';

type Source = 'request' | 'rejection' | 'exception' | 'job';

/** Save a server error. Never throws: logging must not break the request. */
export async function recordError(
  err: unknown,
  source: Source,
  req?: Request,
  status = 500,
): Promise<void> {
  try {
    const e = err instanceof Error ? err : new Error(String(err));
    const path = req ? req.path.replace(/[0-9a-f]{24}/gi, ':id') : undefined;
    const stackTop = (e.stack ?? '').split('\n').slice(0, 3).join('|');
    const fingerprint = createHash('sha1')
      .update(`${source}|${req?.method ?? ''}|${path ?? ''}|${e.message}|${stackTop}`)
      .digest('hex');
    const now = new Date();
    const hit = await ErrorLog.findOneAndUpdate(
      { fingerprint, resolved: false },
      { $inc: { count: 1 }, $set: { lastSeen: now } },
    );
    if (hit) return;
    await ErrorLog.create({
      fingerprint,
      source,
      status,
      message: e.message.slice(0, 1000),
      stack: (e.stack ?? '').slice(0, 8000),
      method: req?.method,
      path,
      userId: (req as { user?: { id?: string } } | undefined)?.user?.id,
      ip: req?.ip,
      requestId: req ? String((req as { id?: unknown }).id ?? '') : undefined,
    });
  } catch (inner) {
    logger.warn({ err: inner }, 'could not save error log');
  }
}

export async function listErrors(q: {
  page: number;
  limit: number;
  resolved?: boolean;
  source?: string;
  search?: string;
}) {
  const filter: Record<string, unknown> = {};
  if (q.resolved !== undefined) filter.resolved = q.resolved;
  if (q.source) filter.source = q.source;
  if (q.search) {
    const rx = new RegExp(q.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ message: rx }, { path: rx }];
  }
  const [items, total, open] = await Promise.all([
    ErrorLog.find(filter)
      .sort({ lastSeen: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .lean(),
    ErrorLog.countDocuments(filter),
    ErrorLog.countDocuments({ resolved: false }),
  ]);
  return {
    items,
    open,
    meta: {
      page: q.page,
      limit: q.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.limit)),
    },
  };
}

export const setResolved = (id: string, resolved: boolean) =>
  ErrorLog.findByIdAndUpdate(id, { resolved }, { new: true }).lean();
export const removeError = (id: string) => ErrorLog.findByIdAndDelete(id);
export const clearResolved = async (): Promise<{ deletedCount: number }> => {
  const r = await ErrorLog.deleteMany({ resolved: true });
  return { deletedCount: r.deletedCount };
};
