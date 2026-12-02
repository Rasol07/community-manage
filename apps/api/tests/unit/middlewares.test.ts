import cookieParser from 'cookie-parser';
import {
  ACCESS_COOKIE,
  TokenProvider,
} from '../../src/modules/auth/token.provider';
import express from 'express';
import request from 'supertest';
import { createAuthenticate } from '../../src/middlewares/authenticate.middleware';
import { errorHandler } from '../../src/middlewares/error-handler.middleware';
import { describe, expect, it } from 'vitest';
import { requireRole } from '../../src/middlewares/require-role.middleware';
import { SignJWT } from 'jose';

const ACCESS_KEY = 'test-access-key'.padEnd(64, 'a');
const REFRESH_KEY = 'test-refresh-key'.padEnd(64, 'b');

const provider = new TokenProvider({
  accessKey: ACCESS_KEY,
  refreshKey: REFRESH_KEY,
});
const authenticate = createAuthenticate(provider);

const app = express();
app.use(cookieParser());
app.get('/me', authenticate, (req, res) => {
  res.json(req.auth);
});
app.get('/admin', authenticate, requireRole('ADMIN'), (req, res) => {
  res.json(req.auth);
});
app.use(errorHandler);

describe('authenticate', () => {
  it('정상 토큰이면 200이고 req.auth가 채워진다.', async () => {
    const token = await provider.signAccess({
      userId: 'user-1',
      role: 'MEMBER',
      tokenVersion: 0,
    });
    const res = await request(app)
      .get('/me')
      .set('Cookie', `${ACCESS_COOKIE}=${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      userId: 'user-1',
      role: 'MEMBER',
    });
  });

  it('쿠키가 없는 경우, 401 UNAUTHENTICATED', async () => {
    const res = await request(app).get('/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('토큰의 만료기한이 지난 경우, 401 TOKEN_EXPIRED', async () => {
    const exp = Math.floor(Date.now() / 1000) - 10;
    const token = await new SignJWT({ role: 'MEMBER', tokenVersion: 0 })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(exp)
      .sign(new TextEncoder().encode(ACCESS_KEY));

    const res = await request(app)
      .get('/me')
      .set('Cookie', `${ACCESS_COOKIE}=${token}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('위조된 토큰이 들어온 경우, 401 UNAUTHENTICATED', async () => {
    const res = await request(app)
      .get('/me')
      .set('Cookie', `${ACCESS_COOKIE}=abc`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });
});

describe('requireRole', () => {
  it('어드민 권한의 토큰이 들어올 경우, 200이며, req.auth가 채워진다.', async () => {
    const token = await provider.signAccess({
      userId: 'admin-1',
      role: 'ADMIN',
      tokenVersion: 0,
    });
    const res = await request(app)
      .get('/admin')
      .set('Cookie', `${ACCESS_COOKIE}=${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      userId: 'admin-1',
      role: 'ADMIN',
    });
  });

  it('MEMBER 권한의 접근 시, 403 FORBIDDEN', async () => {
    const token = await provider.signAccess({
      userId: 'user-1',
      role: 'MEMBER',
      tokenVersion: 0,
    });

    const res = await request(app)
      .get('/admin')
      .set('Cookie', `${ACCESS_COOKIE}=${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('쿠키 없이 /admin 접근 시, 401 UNAUTHENTICATED', async () => {
    const res = await request(app).get('/admin');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });
});
