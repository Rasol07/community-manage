import { ErrorResponse } from '@community/shared';
import { API_PATHS, DEFAULT_ERROR_MESSAGE } from '@/constants/api';
import { ApiError, AuthExpiredError } from './error';

// ① 실패 응답 → ApiError
// 던지지 않고 돌려준다. 던질지 refresh부터 해 볼지는 request()가 정한다.
async function toApiError(res: Response) {
  // api가 꺼졌거나 프록시가 HTML 에러 페이지를 주면 JSON이 아닐 수 있다
  const body: unknown = await res.json().catch(() => null);

  const parsed = ErrorResponse.safeParse(body);
  if (parsed.success) {
    return new ApiError(
      res.status,
      parsed.data.error.code,
      parsed.data.error.message,
    );
  }

  return new ApiError(res.status, 'INTERNAL', DEFAULT_ERROR_MESSAGE);
}

// ② refresh는 동시에 한 번만 (single-flight)
// 진행 중인 refresh가 있으면 새로 보내지 않고 같은 Promise를 기다린다.
let refreshPromise: Promise<boolean> | null = null;

function refreshOnce() {
  refreshPromise ??= fetch(API_PATHS.refresh, { method: 'POST' })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      // 끝나면 비워서 다음 만료 때 다시 refresh할 수 있게
      refreshPromise = null;
    });

  return refreshPromise;
}

// ③ 모든 요청이 거치는 함수
// 401 TOKEN_EXPIRED → refresh 1회 → 원래 요청을 한 번만 다시 보낸다.
export async function request<T>(
  path: string,
  init: RequestInit = {},
  retried = false,
): Promise<T> {
  // init.headers는 객체·배열·Headers 중 무엇이든 올 수 있어서 spread 대신 Headers로 합친다
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, { ...init, headers });

  if (res.ok) {
    // 본문이 없는 응답 (logout, refresh 등)
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  const error = await toApiError(res);

  // retried가 없으면 계속 만료가 나올 때 무한 반복된다
  if (error.code === 'TOKEN_EXPIRED' && !retried) {
    const refreshed = await refreshOnce();
    if (!refreshed) throw new AuthExpiredError();
    return request<T>(path, init, true);
  }

  throw error;
}
