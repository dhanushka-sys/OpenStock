export const ErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
  MODULE_DISABLED: 'MODULE_DISABLED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCodeType = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface ErrorResponsePayload {
  error: {
    code: ErrorCodeType;
    message: string;
    details?: Record<string, unknown> | Array<unknown>;
    timestamp: string;
  };
}

export class AppError extends Error {
  public readonly code: ErrorCodeType;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown> | Array<unknown>;
  public readonly timestamp: string;

  constructor(
    code: ErrorCodeType,
    message: string,
    statusCode = 400,
    details?: Record<string, unknown> | Array<unknown>,
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    this.timestamp = new Date().toISOString();
    Object.setPrototypeOf(this, new.target.prototype);
  }

  public toJSON(): ErrorResponsePayload {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.details ? { details: this.details } : {}),
        timestamp: this.timestamp,
      },
    };
  }

  public static validation(
    message: string,
    details?: Record<string, unknown> | Array<unknown>,
  ): AppError {
    return new AppError(ErrorCode.VALIDATION_ERROR, message, 400, details);
  }

  public static unauthorized(message = 'Authentication required'): AppError {
    return new AppError(ErrorCode.UNAUTHORIZED, message, 401);
  }

  public static forbidden(message = 'Access denied'): AppError {
    return new AppError(ErrorCode.FORBIDDEN, message, 403);
  }

  public static notFound(message = 'Resource not found'): AppError {
    return new AppError(ErrorCode.NOT_FOUND, message, 404);
  }

  public static conflict(message: string): AppError {
    return new AppError(ErrorCode.CONFLICT, message, 409);
  }

  public static insufficientStock(message: string, details?: Record<string, unknown>): AppError {
    return new AppError(ErrorCode.INSUFFICIENT_STOCK, message, 422, details);
  }

  public static moduleDisabled(moduleName: string): AppError {
    return new AppError(
      ErrorCode.MODULE_DISABLED,
      `Module '${moduleName}' is disabled for this organization`,
      403,
    );
  }

  public static internal(message = 'Internal server error'): AppError {
    return new AppError(ErrorCode.INTERNAL_ERROR, message, 500);
  }
}
