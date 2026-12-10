import type { Role } from '@community/shared';

const DISCORD_CDN = 'https://cdn.discordapp.com';

export interface DisplayNameSource {
  nick: string | null;
  globalName: string | null;
  username: string;
}

export interface AvatarSource {
  guildId: string;
  userId: string;
  memberAvatar: string | null;
  userAvatar: string | null;
}

// `/`로 시작하는 사이트 내부 경로만 허용한다.
// `//`, `/\`는 브라우저가 외부 주소로 읽으므로 막는다. (research.md R4)
export function safeNextPath(next: unknown): string {
  return typeof next === 'string' && /^\/(?![/\\])/.test(next) ? next : '/';
}

export function resolveRole(
  memberRoleIds: string[],
  adminRoleIds: string[],
): Role {
  return memberRoleIds.some((id) => adminRoleIds.includes(id))
    ? 'ADMIN'
    : 'MEMBER';
}

// 빈 문자열도 없는 값으로 본다. (research.md R8)
export function resolveDisplayName({
  nick,
  globalName,
  username,
}: DisplayNameSource): string {
  return nick || globalName || username;
}

export function resolveAvatarUrl({
  guildId,
  userId,
  memberAvatar,
  userAvatar,
}: AvatarSource): string {
  if (memberAvatar) {
    return `${DISCORD_CDN}/guilds/${guildId}/users/${userId}/avatars/${memberAvatar}.png`;
  }
  if (userAvatar) {
    return `${DISCORD_CDN}/avatars/${userId}/${userAvatar}.png`;
  }
  // Discord ID는 64비트라 BigInt로 계산한다.
  return `${DISCORD_CDN}/embed/avatars/${(BigInt(userId) >> 22n) % 6n}.png`;
}
