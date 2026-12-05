/** Errors the services throw. `middleware/errorHandler.ts` turns them into HTTP responses. */

export interface ValidationIssue {
  field: string;
  message: string;
}

export class ValidationError extends Error {
  constructor(public readonly issues: ValidationIssue[]) {
    super('Validation failed');
    this.name = 'ValidationError';
  }
}

/** The request is fine, but clashes with existing data (e.g. duplicate email). */
export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

/** Missing, wrong or expired credentials. */
export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

/** The thing asked for does not exist. */
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

/**
 * A business rule says no (HTTP 422). `code` is stable so the frontend can switch on it;
 * `message` is the text from the backlog.
 */
export class RuleViolationError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'RuleViolationError';
  }
}

/** Logged in with the right role, but the thing belongs to someone else (HTTP 403). */
export class ForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ForbiddenError';
  }
}
