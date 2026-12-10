import { describe, expect, it } from 'vitest';
import {
  type AvatarSource,
  resolveAvatarUrl,
  resolveDisplayName,
  resolveRole,
  safeNextPath,
} from '../../src/modules/auth/auth.helpers';

const CDN = 'https://cdn.discordapp.com';

describe('safeNextPath', () => {
  it.each(['/', '/admin', '/admin/users?page=2', '/admin/users#history'])(
    '내부 경로 %s 는 그대로 돌려준다',
    (next) => {
      expect(safeNextPath(next)).toBe(next);
    },
  );

  it.each([
    '//evil.com',
    '/\\evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    'admin',
    '',
    undefined,
    null,
    ['/a', '/b'],
    123,
  ])('%j 는 / 로 바꾼다', (next) => {
    expect(safeNextPath(next)).toBe('/');
  });
});

describe('resolveRole', () => {
  const adminRoleIds = ['111', '222'];

  it.each([
    [['999', '222'], adminRoleIds, 'ADMIN'],
    [['999', '888'], adminRoleIds, 'MEMBER'],
    [[], adminRoleIds, 'MEMBER'],
    [['111', '222'], [], 'MEMBER'], // 관리자 역할 설정이 비어 있으면 아무도 ADMIN이 아니다
  ])('역할 %j, 관리자 역할 %j → %s', (memberRoleIds, admins, expected) => {
    expect(resolveRole(memberRoleIds, admins)).toBe(expected);
  });
});

describe('resolveDisplayName', () => {
  it.each([
    [{ nick: '별명', globalName: '표시이름', username: 'user' }, '별명'],
    [{ nick: null, globalName: '표시이름', username: 'user' }, '표시이름'],
    [{ nick: null, globalName: null, username: 'user' }, 'user'],
    [{ nick: '', globalName: '', username: 'user' }, 'user'],
  ])('%j → %s', (source, expected) => {
    expect(resolveDisplayName(source)).toBe(expected);
  });
});

describe('resolveAvatarUrl', () => {
  const base: AvatarSource = {
    guildId: '900000000000000001',
    userId: '80351110224678912',
    memberAvatar: null,
    userAvatar: null,
  };

  it('서버 아바타가 가장 우선이다', () => {
    expect(
      resolveAvatarUrl({ ...base, memberAvatar: 'm', userAvatar: 'u' }),
    ).toBe(`${CDN}/guilds/${base.guildId}/users/${base.userId}/avatars/m.png`);
  });

  it('서버 아바타가 없으면 사용자 아바타, 애니메이션도 .png', () => {
    expect(resolveAvatarUrl({ ...base, userAvatar: 'a_anim' })).toBe(
      `${CDN}/avatars/${base.userId}/a_anim.png`,
    );
  });

  // 긴 ID는 Number로 계산하면 32비트로 잘려 틀린 index가 나온다
  it.each([
    ['80351110224678912', 5],
    ['175928847299117063', 2],
    ['1', 0],
  ])('아바타가 없으면 기본 아바타: %s → %i', (userId, index) => {
    expect(resolveAvatarUrl({ ...base, userId })).toBe(
      `${CDN}/embed/avatars/${index}.png`,
    );
  });
});
