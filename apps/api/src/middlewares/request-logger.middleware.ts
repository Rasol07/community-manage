import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { logger } from '../lib/logger';

export const requestLogger: RequestHandler = (req, res, next) => {
  const reqId = randomUUID();
  const start = performance.now();
  const log = logger.child({ reqId });

  // 응답이 다 나간 뒤에 한 줄 남김
  res.on('finish', () => {
    log.info(
      {
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        ms: Math.round(performance.now() - start),
      },
      'request',
    );
  });
  next();
};
