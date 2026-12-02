export const ErrorCodes = {
  // Common Errors
  INTERNAL_SERVER_ERROR: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected internal server error occurred.', status: 500 },
  BAD_REQUEST: { code: 'BAD_REQUEST', message: 'Invalid request parameters or payload.', status: 400 },
  UNAUTHORIZED: { code: 'UNAUTHORIZED', message: 'Authentication is required to access this resource.', status: 401 },
  FORBIDDEN: { code: 'FORBIDDEN', message: 'You do not have permission to access this resource.', status: 403 },
  NOT_FOUND: { code: 'NOT_FOUND', message: 'The requested resource could not be found.', status: 404 },
  VALIDATION_ERROR: { code: 'VALIDATION_ERROR', message: 'Data validation failed.', status: 422 },
  TOO_MANY_REQUESTS: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests, please try again later.', status: 429 },
  
  // Database / Entity Errors
  RECORD_ALREADY_EXISTS: { code: 'RECORD_ALREADY_EXISTS', message: 'A record with the given unique identifier already exists.', status: 409 },
  RECORD_NOT_FOUND: { code: 'RECORD_NOT_FOUND', message: 'The specified database record was not found.', status: 404 },
  FOREIGN_KEY_VIOLATION: { code: 'FOREIGN_KEY_VIOLATION', message: 'Operation failed due to a foreign key constraint violation.', status: 400 },
  
  // Custom Business Logic Errors
  ORGANIZATION_NOT_ACTIVE: { code: 'ORGANIZATION_NOT_ACTIVE', message: 'The organization is currently not active.', status: 400 },
} as const;

export type ErrorCodeKey = keyof typeof ErrorCodes;
