import { App } from './app';
import { createContainer } from './di/container';
import { logger } from './lib/logger';

async function bootstrap() {
  const cradle = createContainer();

  const app = new App(cradle);
  await app.listen(cradle.config.port);
}

bootstrap().catch((error) => {
  logger.error({ err: error }, '애플리케이션 시작 실패');
  process.exitCode = 1;
});
