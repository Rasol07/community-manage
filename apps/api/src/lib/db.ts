import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from '../../prisma/contract';
import contractJson from '../../prisma/contract.json' with { type: 'json' };
import { env } from '../config/env.js';
export type Db = typeof db;
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export const contract = contractFromJson<Contract>(contractJson);

export const db = postgres({
  contract,
  url: env.DATABASE_URL,
});
