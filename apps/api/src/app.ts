import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import type { Controller } from './common/controller';
import type { Cradle } from './di/container';
import {
  errorHandler,
  notFoundHandler,
} from './middlewares/error-handler.middleware';
import { requestLogger } from './middlewares/request-logger.middleware';
import { verifyOrigin } from './middlewares/verify-origin.middleware';
import { logger } from './lib/logger';

export class App {
  readonly app: Express;

  // PROXY 모드의 cradle을 그대로 넘길 수 있다: new App(container.cradle)
  constructor({ controller, config }: Pick<Cradle, 'controller' | 'config'>) {
    this.app = express();
    this.#middleware(config);
    this.#routes(controller);
    this.#errorHandling();
  }

  #middleware(config: Cradle['config']) {
    this.app.use(requestLogger);
    this.app.use(cookieParser(config.cookieSecret));
    this.app.use(express.json());
    this.app.use(verifyOrigin);
  }

  #routes(controller: Controller) {
    this.app.use('/api', controller.routes());
  }

  // 순서 중요: 라우트에 안 걸린 요청 → 404 에러로 변환 → errorHandler가 응답
  #errorHandling() {
    this.app.use(notFoundHandler);
    this.app.use(errorHandler);
  }

  listen(port: number) {
    return new Promise<void>((resolve, reject) => {
      this.app.listen(port, (error) => {
        if (error) {
          reject(error);
          return;
        }

        logger.info({ port }, '서버 시작');
        resolve();
      });
    });
  }
}
