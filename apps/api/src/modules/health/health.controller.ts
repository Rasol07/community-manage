import type { db } from '../../lib/db';

export class HealthController {
  constructor(private readonly database: typeof db) {}
}
