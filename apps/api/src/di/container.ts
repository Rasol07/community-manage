import { env } from '../config/env';
import { db } from '../lib/db';
import { TokenProvider } from '../modules/auth/token.provider';

export const createContainer = () => {
  const tokenProvider = new TokenProvider({
    accessKey: env.JWT_ACCESS_SECRET,
    refreshKey: env.JWT_REFRESH_SECRET,
  });

  return {
    config: {
      port: env.PORT,
      cookieSecret: env.COOKIE_SIGNING_SECRET,
    },
    db,
    tokenProvider,
  };
};

export type Container = ReturnType<typeof createContainer>;
