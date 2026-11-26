import type { HealthController } from '../modules/health/health.controller';
import { BaseController } from './base.controller';

export class Controller extends BaseController {
  #healthController: HealthController;

  constructor({ healthController }: { healthController: HealthController }) {
    super();
    this.#healthController = healthController;
  }

  routes() {
    this.router.use('/health', this.#healthController.routes());
    return this.router;
  }
}
