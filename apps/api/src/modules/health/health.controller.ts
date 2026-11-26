import { BaseController } from '../../common/base.controller';
import type { HealthService } from './health.service';
import type { Request, Response } from 'express';

export class HealthController extends BaseController {
  #healthService: HealthService;

  constructor({ healthService }: { healthService: HealthService }) {
    super();
    this.#healthService = healthService;
  }

  routes() {
    this.router.get('/', async (_req: Request, res: Response) => {
      const response = await this.#healthService.check();
      return res.status(200).json(response);
    });

    return this.router;
  }
}
