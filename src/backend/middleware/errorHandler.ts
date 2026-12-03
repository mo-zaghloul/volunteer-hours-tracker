import type { ErrorRequestHandler } from 'express';
import {
  AuthenticationError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  RuleViolationError,
  ValidationError,
} from '../errors';

/** Register LAST in app.ts. Routes just call `next(error)`. */
// Express recognises error handlers by their 4 parameters, so `_next` must stay.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ValidationError) {
    res.status(400).json({ error: 'VALIDATION_ERROR', issues: error.issues });
  } else if (error instanceof ConflictError) {
    res.status(409).json({ error: 'CONFLICT', message: error.message });
  } else if (error instanceof AuthenticationError) {
    res.status(401).json({ error: 'UNAUTHORIZED', message: error.message });
  } else if (error instanceof ForbiddenError) {
    res.status(403).json({ error: 'FORBIDDEN', message: error.message });
  } else if (error instanceof RuleViolationError) {
    res.status(422).json({ error: error.code, message: error.message });
  } else if (error instanceof NotFoundError) {
    res.status(404).json({ error: 'NOT_FOUND', message: error.message });
  } else if (error?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'INVALID_JSON', message: 'Request body is not valid JSON' });
  } else {
    console.error(error);
    res.status(500).json({ error: 'INTERNAL_ERROR' });
  }
};
