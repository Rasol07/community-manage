import type { Db, Tx } from '../../lib/db';

export class HealthRepository {
  #db;

  constructor({ db }: { db: Db }) {
    this.#db = db;
  }

  ping({ tx }: { tx?: Tx } = {}) {
    const db = tx ?? this.#db;
    return db.orm.public.User.select('id').first();
  }
}
