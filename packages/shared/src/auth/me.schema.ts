import { z } from 'zod';
import { Role } from './role';

export const MeResponse = z.object({
  id: z.string(),
  discordId: z.string(),
  displayName: z.string(),
  avatarUrl: z.url(),
  role: Role,
});
export type MeResponse = z.infer<typeof MeResponse>;
