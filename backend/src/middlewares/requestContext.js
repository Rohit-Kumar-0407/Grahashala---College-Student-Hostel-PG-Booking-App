import { randomUUID } from 'node:crypto';

export function requestContext(req, res, next) {
  const headerId = req.header('x-request-id');
  const requestId = headerId && headerId.trim() ? headerId : randomUUID();
  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);
  next();
}
