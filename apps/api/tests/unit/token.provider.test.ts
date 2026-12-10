// 한 번 키 같은 거 주고 나서 확인해보기
// 키 가져온 게 잘 동작하는지 알기 위해서 값 만들 필요가 있는 거구나

import { SignJWT } from 'jose';
import { TokenProvider } from '../../src/modules/auth/token.provider';
import { describe, expect, it } from 'vitest';

const ACCESS_KEY = 'test-access-key'.padEnd(64, 'a');
const REFRESH_KEY = 'test-refresh-key'.padEnd(64, 'b');

// 검사용 프로바이더 가져오기
const provider = new TokenProvider({
  accessKey: ACCESS_KEY,
  refreshKey: REFRESH_KEY,
});

// 토큰 만들어서 검증하게
async function signCustom({
  payload = { role: 'MEMBER', tokenVersion: 0 },
  alg = 'HS256',
  exp = '15m' as string | number,
  key = ACCESS_KEY,
} = {}) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg })
    .setSubject('user-1')
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(new TextEncoder().encode(key));
}

describe('Token Provider', () => {
  it('발급한 토큰은 검증을 통과한 후, payload를 내놓는다.', async () => {
    const token = await provider.signAccess({
      userId: 'user-1',
      role: 'ADMIN',
      tokenVersion: 3,
    });
    const result = await provider.verifyAccess(token);

    expect(result).toEqual({
      ok: true,
      payload: { userId: 'user-1', role: 'ADMIN', tokenVersion: 3 },
    });
  });

  it('토큰의 만료시간이 지날 경우, reason이 expired인 오류를 내놓는다', async () => {
    const token = await signCustom({ exp: Math.floor(Date.now() / 1000) - 10 });
    const result = await provider.verifyAccess(token);

    expect(result).toEqual({
      ok: false,
      reason: 'expired',
    });
  });

  it('다른 키의 토큰이 들어올 경우, reason이 invalid인 오류를 내놓는다.', async () => {
    const token = await signCustom({ key: 'another-key'.padEnd(64, 'x') });
    const result = await provider.verifyAccess(token);

    expect(result).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  it('토큰의 알고리즘이 불일치할 경우, reason이 invalid인 오류를 내놓는다.', async () => {
    const token = await signCustom({ alg: 'HS512' });
    const result = await provider.verifyAccess(token);

    expect(result).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  it('토큰의 payload 값의 형식이 다를 경우, reason이 invalid인 오류를 내놓는다.', async () => {
    const token = await signCustom({
      payload: {
        role: 'SUPERADMIN',
        tokenVersion: 0,
      },
    });
    const result = await provider.verifyAccess(token);

    expect(result).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  it('payload 값이 변경되는 경우, reason이 invalid인 오류를 내놓는다.', async () => {
    const token = await provider.signAccess({
      userId: 'user-1',
      role: 'MEMBER',
      tokenVersion: 0,
    });
    const [header, , signature] = token.split('.');
    const fakePayload = Buffer.from(
      JSON.stringify({ sub: 'user-1', role: 'ADMIN', tokenVersion: 0 }),
    ).toString('base64url');
    const fakeToken = `${header}.${fakePayload}.${signature}`;
    const result = await provider.verifyAccess(fakeToken);

    expect(result).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  it('맞지 않은 형식의 토큰을 전달받은 경우, reason이 invalid인 오류를 내놓는다.', async () => {
    const result = await provider.verifyAccess('asb');

    expect(result).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  // refresh 토큰 검사
  it('발급한 refresh 토큰은 검증을 통과한 후, payload를 내놓는다.', async () => {
    const iat0 = Math.floor(Date.now() / 1000);
    const token = await provider.signRefresh({
      userId: 'user-1',
      tokenVersion: 3,
      iat0: iat0,
    });
    const result = await provider.verifyRefresh(token);

    expect(result).toEqual({
      ok: true,
      payload: {
        userId: 'user-1',
        tokenVersion: 3,
        iat0,
      },
    });
  });

  it('refresh 만료 기간 이후 시, reason이 expired인 오류를 내놓는다.', async () => {
    const iat0 = Math.floor(Date.now() / 1000) - 15 * 24 * 60 * 60;
    const token = await provider.signRefresh({
      userId: 'user-1',
      tokenVersion: 3,
      iat0: iat0,
    });

    const result = await provider.verifyRefresh(token);

    expect(result).toEqual({
      ok: false,
      reason: 'expired',
    });
  });

  it('access token으로 refresh token 인증 시, reason이 invalid인 오류를 내놓는다.', async () => {
    const token = await provider.signAccess({
      userId: 'user-1',
      role: 'ADMIN',
      tokenVersion: 3,
    });
    const result = await provider.verifyRefresh(token);

    expect(result).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  it('refresh token으로 access token 인증 시, reason이 invalid인 오류를 내놓는다.', async () => {
    const iat0 = Math.floor(Date.now() / 1000);
    const token = await provider.signRefresh({
      userId: 'user-1',
      tokenVersion: 3,
      iat0: iat0,
    });
    const result = await provider.verifyAccess(token);

    expect(result).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });
});
