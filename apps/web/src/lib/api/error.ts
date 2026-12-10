import type { ErrorCode } from '@community/shared';

// HTTP Exception
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Auth Error - expired : HTTP 관련 오류가 아님
export class AuthExpiredError extends Error {
  constructor(message = '로그인이 만료되었습니다.') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}
