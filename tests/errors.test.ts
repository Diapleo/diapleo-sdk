import { describe, it, expect } from 'vitest'
import {
  DiapleoError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  RateLimitError,
  ServerError,
  mapError,
} from '../src/errors.js'
import type { ErrorResponse } from '../src/types.js'

function makeError(code: string, message: string, status: number): ErrorResponse {
  return { success: false, data: null, error: { code, message, status } }
}

describe('mapError', () => {
  it('maps UNAUTHORIZED to UnauthorizedError', () => {
    const err = mapError(makeError('UNAUTHORIZED', 'Invalid API key', 401))
    expect(err).toBeInstanceOf(UnauthorizedError)
    expect(err.code).toBe('UNAUTHORIZED')
    expect(err.status).toBe(401)
  })

  it('maps FORBIDDEN to ForbiddenError', () => {
    const err = mapError(makeError('FORBIDDEN', 'Upgrade plan', 403))
    expect(err).toBeInstanceOf(ForbiddenError)
    expect(err.status).toBe(403)
  })

  it('maps NOT_FOUND to NotFoundError', () => {
    const err = mapError(makeError('NOT_FOUND', 'Not found', 404))
    expect(err).toBeInstanceOf(NotFoundError)
    expect(err.code).toBe('NOT_FOUND')
  })

  it('maps PROTOCOL_NOT_FOUND to NotFoundError', () => {
    const err = mapError(makeError('PROTOCOL_NOT_FOUND', 'Protocol not found', 404))
    expect(err).toBeInstanceOf(NotFoundError)
    expect(err.code).toBe('PROTOCOL_NOT_FOUND')
  })

  it('maps INVALID_REQUEST to ValidationError with status 400', () => {
    const err = mapError(makeError('INVALID_REQUEST', 'Bad params', 400))
    expect(err).toBeInstanceOf(ValidationError)
    expect(err.status).toBe(400)
  })

  it('maps UNPROCESSABLE to ValidationError with status 422', () => {
    const err = mapError(makeError('UNPROCESSABLE', 'Semantic error', 422))
    expect(err).toBeInstanceOf(ValidationError)
    expect(err.status).toBe(422)
  })

  it('maps RATE_LIMIT_EXCEEDED to RateLimitError with retryAfter', () => {
    const err = mapError(makeError('RATE_LIMIT_EXCEEDED', 'Too many requests', 429), 30)
    expect(err).toBeInstanceOf(RateLimitError)
    expect((err as RateLimitError).retryAfter).toBe(30)
  })

  it('maps INTERNAL_ERROR to ServerError', () => {
    const err = mapError(makeError('INTERNAL_ERROR', 'Server error', 500))
    expect(err).toBeInstanceOf(ServerError)
    expect(err.status).toBe(500)
  })

  it('maps DATA_UNAVAILABLE to ServerError', () => {
    const err = mapError(makeError('DATA_UNAVAILABLE', 'Service down', 503))
    expect(err).toBeInstanceOf(ServerError)
    expect(err.status).toBe(503)
  })

  it('maps unknown codes to DiapleoError', () => {
    const err = mapError(makeError('UNKNOWN_CODE', 'Something', 418))
    expect(err).toBeInstanceOf(DiapleoError)
    expect(err.code).toBe('UNKNOWN_CODE')
    expect(err.status).toBe(418)
  })

  it('preserves details when present', () => {
    const body: ErrorResponse = {
      success: false,
      data: null,
      error: {
        code: 'INVALID_REQUEST',
        message: 'Bad params',
        status: 400,
        details: { page: ['must be positive'] },
      },
    }
    const err = mapError(body)
    expect(err.details).toEqual({ page: ['must be positive'] })
  })
})

describe('error inheritance', () => {
  it('all errors extend DiapleoError', () => {
    expect(new UnauthorizedError('x')).toBeInstanceOf(DiapleoError)
    expect(new ForbiddenError('x')).toBeInstanceOf(DiapleoError)
    expect(new NotFoundError('NOT_FOUND', 'x')).toBeInstanceOf(DiapleoError)
    expect(new ValidationError('INVALID_REQUEST', 'x', 400)).toBeInstanceOf(DiapleoError)
    expect(new RateLimitError('x', 60)).toBeInstanceOf(DiapleoError)
    expect(new ServerError('INTERNAL_ERROR', 'x', 500)).toBeInstanceOf(DiapleoError)
  })

  it('all errors extend Error', () => {
    expect(new DiapleoError('CODE', 'msg', 500)).toBeInstanceOf(Error)
  })
})
