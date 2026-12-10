import { z } from 'zod';

export const LoginErrorCode = z.enum([
  'cancelled',
  'invalid_state',
  'not_member',
  'temporary',
]);

export type LoginErrorCode = z.infer<typeof LoginErrorCode>;

export const LOGIN_ERROR_MESSAGES: Record<LoginErrorCode, string> = {
  cancelled: '로그인이 취소되었습니다.',
  invalid_state: '로그인 요청이 만료되었습니다. 다시 시도해 주세요.',
  not_member: '커뮤니티 Discord 서버 멤버만 이용할 수 있습니다.',
  temporary: '잠시 후 다시 시도해 주세요.',
};
