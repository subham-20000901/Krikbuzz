import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Centralized error handler: translates known error classes into safe JSON
 * responses and never leaks stack traces or database internals to clients.
 */
export default function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => e.message);
  } else if (err?.code === 11000) {
    status = 409;
    message = 'A resource with these details already exists';
    details = undefined;
  } else if (err?.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier';
  } else if (!(err instanceof ApiError) && status === 500) {
    // Unexpected errors are logged server-side only.
    console.error('[error]', err);
    message = 'Internal server error';
  }

  res.status(status).json({
    error: message,
    ...(details ? { details } : {}),
    ...(env.nodeEnv === 'development' && status === 500 && err.stack
      ? { stack: err.stack }
      : {}),
  });
}
