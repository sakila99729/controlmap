import { ErrorCodes, ErrorCodeKey } from './errorCodes';

export class AppError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly details?: any;

  constructor(errorKey: ErrorCodeKey, customMessage?: string, details?: any) {
    const errorInfo = ErrorCodes[errorKey];
    
    // Fallback to internal server error if an invalid key is somehow passed
    if (!errorInfo) {
      super(customMessage || 'An unknown error occurred');
      this.code = 'UNKNOWN_ERROR';
      this.status = 500;
      this.details = details;
      return;
    }

    super(customMessage || errorInfo.message);
    this.code = errorInfo.code;
    this.status = errorInfo.status;
    this.details = details;
    
    // Capturing stack trace, excluding constructor call from it.
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Helper to format the error into a standard API JSON response
   */
  public toJSON() {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        details: this.details || undefined,
      },
    };
  }
}
