import type { ErrorResponse } from './types.js'

export class DiapleoError extends Error {
  readonly code: string
  readonly status: number
  readonly details?: Record<string, string[]>

  constructor(code: string, message: string, status: number, details?: Record<string, string[]>) {
    super(message)
    this.name = 'DiapleoError'
    this.code = code
    this.status = status
    this.details = details
  }
}

export class UnauthorizedError extends DiapleoError {
  constructor(message: string, details?: Record<string, string[]>) {
    super('UNAUTHORIZED', message, 401, details)
    this.name = 'UnauthorizedError'
  }
}

export class ForbiddenError extends DiapleoError {
  constructor(message: string, details?: Record<string, string[]>) {
    super('FORBIDDEN', message, 403, details)
    this.name = 'ForbiddenError'
  }
}

export class NotFoundError extends DiapleoError {
  constructor(code: string, message: string, details?: Record<string, string[]>) {
    super(code, message, 404, details)
    this.name = 'NotFoundError'
  }
}

export class ValidationError extends DiapleoError {
  constructor(code: string, message: string, status: number, details?: Record<string, string[]>) {
    super(code, message, status, details)
    this.name = 'ValidationError'
  }
}

export class RateLimitError extends DiapleoError {
  readonly retryAfter: number

  constructor(message: string, retryAfter: number, details?: Record<string, string[]>) {
    super('RATE_LIMIT_EXCEEDED', message, 429, details)
    this.name = 'RateLimitError'
    this.retryAfter = retryAfter
  }
}

export class ServerError extends DiapleoError {
  constructor(code: string, message: string, status: number, details?: Record<string, string[]>) {
    super(code, message, status, details)
    this.name = 'ServerError'
  }
}

/**
 * Maps an API error response to the appropriate typed error class.
 */
export function mapError(body: ErrorResponse, retryAfter?: number): DiapleoError {
  const { code, message, status, details } = body.error

  switch (code) {
    case 'UNAUTHORIZED':
      return new UnauthorizedError(message, details)
    case 'FORBIDDEN':
      return new ForbiddenError(message, details)
    case 'NOT_FOUND':
    case 'PROTOCOL_NOT_FOUND':
      return new NotFoundError(code, message, details)
    case 'INVALID_REQUEST':
      return new ValidationError(code, message, 400, details)
    case 'UNPROCESSABLE':
      return new ValidationError(code, message, 422, details)
    case 'RATE_LIMIT_EXCEEDED':
      return new RateLimitError(message, retryAfter ?? 60, details)
    case 'INTERNAL_ERROR':
      return new ServerError(code, message, 500, details)
    case 'DATA_UNAVAILABLE':
      return new ServerError(code, message, 503, details)
    default:
      return new DiapleoError(code, message, status, details)
  }
}
