import { z } from 'zod';
import { logger } from '../../lib/logger';

const DISCORD_API = 'https://discord.com/api/v10';
const TIMEOUT_MS = 5000;

// 예외 처리
export class DiscordUnavailableError extends Error {
  constructor(message = 'Discord API를 사용할 수 없습니다.') {
    super(message);
    this.name = 'DiscordUnavailableError';
  }
}

// 데이터 zod 처리
const TokenResponse = z.object({ access_token: z.string() });

const DiscordUser = z.object({
  id: z.string(),
  username: z.string(),
  global_name: z.string().nullish(),
  avatar: z.string().nullish(),
});

const DiscordMember = z.object({
  nick: z.string().nullish(),
  avatar: z.string().nullish(),
  roles: z.array(z.string()),
});

const RateLimitBody = z.object({ retry_after: z.number() });

export type DiscordUser = z.infer<typeof DiscordUser>;
export type DiscordMember = z.infer<typeof DiscordMember>;

// Discord 클라이언트 객체
export class DiscordClient {
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly botToken: string;
  private readonly redirectUri: string;
  private readonly guildId: string;

  constructor(config: {
    clientId: string;
    clientSecret: string;
    botToken: string;
    redirectUri: string;
    guildId: string;
  }) {
    this.clientId = config.clientId;
    this.clientSecret = config.clientSecret;
    this.botToken = config.botToken;
    this.redirectUri = config.redirectUri;
    this.guildId = config.guildId;
  }

  // 요청 날리기: 타임아웃, 네트워크 오류, 로그, 429 재시도(1회)
  private async request(
    path: string,
    init: RequestInit = {},
    retried = false,
  ): Promise<Response> {
    const start = Date.now();

    let res: Response;
    try {
      res = await fetch(`${DISCORD_API}${path}`, {
        ...init,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new DiscordUnavailableError();
    }

    // 토큰·body는 남기지 않는다
    logger.debug(
      { path, status: res.status, ms: Date.now() - start },
      'discord',
    );

    if (res.status === 429 && !retried) {
      const body = RateLimitBody.safeParse(await res.json().catch(() => null));
      const waitSec = body.success ? body.data.retry_after : 1;
      await new Promise((resolve) => setTimeout(resolve, waitSec * 1000));
      return this.request(path, init, true);
    }

    return res;
  }

  async exchangeCode(code: string): Promise<string> {
    const basic = btoa(`${this.clientId}:${this.clientSecret}`);

    const res = await this.request('/oauth2/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.redirectUri,
      }),
    });

    if (!res.ok) throw new DiscordUnavailableError();

    const parsed = TokenResponse.safeParse(await res.json());
    if (!parsed.success) throw new DiscordUnavailableError();

    return parsed.data.access_token;
  }

  async getCurrentUser(accessToken: string): Promise<DiscordUser> {
    const res = await this.request('/users/@me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) throw new DiscordUnavailableError();

    const parsed = DiscordUser.safeParse(await res.json());
    if (!parsed.success) throw new DiscordUnavailableError();

    return parsed.data;
  }

  async getGuildMember(userId: string): Promise<DiscordMember | null> {
    const res = await this.request(
      `/guilds/${this.guildId}/members/${userId}`,
      {
        headers: { Authorization: `Bot ${this.botToken}` },
      },
    );

    if (res.status === 404) return null;
    if (!res.ok) throw new DiscordUnavailableError();

    const parsed = DiscordMember.safeParse(await res.json());
    if (!parsed.success) throw new DiscordUnavailableError();

    return parsed.data;
  }
}
