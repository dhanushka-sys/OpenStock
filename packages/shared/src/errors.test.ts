import { describe, it, expect } from 'vitest';
import { AppError, ErrorCode } from './errors.js';

describe('AppError', () => {
  it('creates validation error with status 400', () => {
    const error = AppError.validation('Invalid product name', { field: 'name' });
    expect(error.code).toBe(ErrorCode.VALIDATION_ERROR);
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe('Invalid product name');
    expect(error.details).toEqual({ field: 'name' });
  });

  it('creates insufficient stock error with status 422', () => {
    const error = AppError.insufficientStock('Available stock is less than requested quantity');
    expect(error.code).toBe(ErrorCode.INSUFFICIENT_STOCK);
    expect(error.statusCode).toBe(422);
  });

  it('formats to standard error JSON structure', () => {
    const error = AppError.forbidden('Forbidden');
    const json = error.toJSON();
    expect(json.error.code).toBe(ErrorCode.FORBIDDEN);
    expect(json.error.message).toBe('Forbidden');
    expect(json.error.timestamp).toBeDefined();
  });
});
