import type { HealthResponse } from '@community/shared';
import type { HealthRepository } from './health.repository';

export class HealthService {
  #healthRepository: HealthRepository;

  constructor({ healthRepository }: { healthRepository: HealthRepository }) {
    this.#healthRepository = healthRepository;
  }

  async check() {
    await this.#healthRepository.ping();
    const response: HealthResponse = { status: 'ok' };
    return response;
  }
}
