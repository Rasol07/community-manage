import {
  asClass,
  asValue,
  createContainer as createAwilixContainer,
  InjectionMode,
  Lifetime,
  type AwilixContainer,
  type Resolver,
} from 'awilix';
import { Controller } from '../common/controller';
import { env } from '../config/env';
import { db, type Db } from '../lib/db';
import { TokenProvider } from '../modules/auth/token.provider';
import { HealthController } from '../modules/health/health.controller';
import { HealthRepository } from '../modules/health/health.repository';
import { HealthService } from '../modules/health/health.service';

// 컨테이너에 등록하는 모든 것의 이름과 타입.
// PROXY 모드라 생성자 `{ 이름 }` 구조분해가 이 이름으로 주입된다.
export interface Cradle {
  config: { port: number; cookieSecret: string };
  db: Db;
  tokenProvider: TokenProvider;
  healthRepository: HealthRepository;
  healthService: HealthService;
  healthController: HealthController;
  controller: Controller;
}

export type Container = AwilixContainer<Cradle>;

export const createContainer = (): Container => {
  const container = createAwilixContainer<Cradle>({
    injectionMode: InjectionMode.PROXY,
    strict: true,
  });

  container.register({
    config: asValue({
      port: env.PORT,
      cookieSecret: env.COOKIE_SIGNING_SECRET,
    }),
    db: asValue(db),
    tokenProvider: asValue(
      new TokenProvider({
        accessKey: env.JWT_ACCESS_SECRET,
        refreshKey: env.JWT_REFRESH_SECRET,
      }),
    ),

    // 클래스는 awilix가 이름으로 의존성을 찾아 생성
    healthRepository: asClass(HealthRepository, {
      lifetime: Lifetime.SINGLETON,
    }),
    healthService: asClass(HealthService, { lifetime: Lifetime.SINGLETON }),
    healthController: asClass(HealthController, {
      lifetime: Lifetime.SINGLETON,
    }),
    controller: asClass(Controller, { lifetime: Lifetime.SINGLETON }),
  } satisfies { [K in keyof Cradle]: Resolver<Cradle[K]> });

  return container;
};
