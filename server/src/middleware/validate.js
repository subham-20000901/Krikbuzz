import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

/** Converts express-validator results into a consistent 400 ApiError. */
export default function validate(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(
      new ApiError(
        400,
        'Validation failed',
        errors.array().map(({ msg, path }) => ({ field: path, message: msg }))
      )
    );
  }
  return next();
}
