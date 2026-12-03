import { isNull, isString } from 'lodash-es'
import { z } from 'zod'
import config from '@/config'
import type { APIResponse } from '@/stores/types'
import { Err, Ok } from 'ts-results'

// Rodauth returns errors as either:
//   { error: "message" }
//   { "field-error": ["field_name", "error message"], error: "message" }
// Custom Rails controllers return:
//   { errors: { field: ["error 1"] } }
const apiErrorBodySchema = z.object({
  errors: z.record(z.string(), z.array(z.string())).optional(),
  error: z.string().optional(),
  'field-error': z.tuple([z.string(), z.string()]).optional(),
})

import { global } from '@/i18n'
import { useAuthStore } from '@/stores/modules/auth'
import { useAccountStore } from '@/stores/modules/account'
import { useFlightsStore } from '@/stores/modules/flights'
import { useFlightStore } from '@/stores/modules/flight'

interface RequestArgs {
  method?: string
  path: string
  body?: Record<string, unknown> | FormData | string
  /** Don't log the user out if the response is 401 (for endpoints where 401
   *  is a business-logic outcome, e.g. login, password reset request). */
  skipResetAuth?: boolean
  /** Don't include the Authorization header (for fully public endpoints). */
  unauthenticated?: boolean
  /** Authenticate with this JWT instead of the session's (e.g. the token a
   *  WebAuthn options response binds its challenge to). The session doesn't
   *  own this token, so a 401 is returned as-is rather than refreshing or
   *  resetting the session. */
  bearerToken?: string
  /** Internal: suppress the refresh-and-retry on 401. Set on the refresh
   *  request itself and on the single post-refresh replay so neither can
   *  recurse back into another refresh. */
  skipRefresh?: boolean
}

// Retried on cold-start failures: Fly's proxy returns 504 without CORS
// headers when the backend is slow to wake, which surfaces in the browser
// as a generic network error (fetch rejects, not a readable status). A
// single retry after a short delay is enough to cover typical Fly + Neon
// wake latency.
const RETRY_DELAY_MS = 2000

// Coalesces concurrent token refreshes. When several in-flight requests get a
// 401 at once they all await this single promise, so the refresh token (which
// Rodauth rotates on use) is spent exactly once per expiry.
let inFlightRefresh: Promise<boolean> | null = null

// Returned to callers after an unrecoverable 401: see failAuth() below.
const NEVER_SETTLES = new Promise<Response>(() => undefined)

function refreshAccessTokenOnce(auth: ReturnType<typeof useAuthStore>): Promise<boolean> {
  inFlightRefresh ??= auth.refreshAccessToken().finally(() => {
    inFlightRefresh = null
  })
  return inFlightRefresh
}

/**
 * Reads the JWT Rodauth returns in a response's Authorization header.
 *
 * @param response A response from the API.
 * @return The JWT, or `null` when the response carries none.
 */
export function authorizationToken(response: Response): string | null {
  const authorization = response.headers.get('Authorization')
  return authorization ? authorization.replace(/^Bearer\s+/, '') : null
}

export async function request({
  method,
  path,
  body,
  skipResetAuth,
  unauthenticated,
  bearerToken,
  skipRefresh,
}: RequestArgs): Promise<Response> {
  const auth = useAuthStore()
  const account = useAccountStore()
  const flights = useFlightsStore()

  let serializedBody: FormData | string
  if (!(body instanceof FormData) && !isString(body)) {
    serializedBody = JSON.stringify(body)
  } else {
    serializedBody = body
  }

  const url = config.APIURL + path

  const authorizationHeader = (): string | null => {
    if (bearerToken !== undefined) return `Bearer ${bearerToken}`
    return unauthenticated ? null : auth.authHeader
  }

  // Rebuilt per attempt so a replay after refresh carries the new token.
  const buildInit = (): RequestInit => {
    // `Accept-Language` is a forbidden header for fetch, so the active locale is sent
    // out-of-band; the backend reads it to localize validation errors and flash messages.
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Locale': global.locale.value,
    }
    const authorization = authorizationHeader()
    if (!isNull(authorization)) headers.Authorization = authorization
    if (!(body instanceof FormData) && !isString(body)) {
      headers['Content-Type'] = 'application/json'
    }
    return {
      method: method ?? 'get',
      body: serializedBody,
      headers,
      credentials: 'include',
    }
  }

  const fetchWithColdStartRetry = async (retriesLeft: number): Promise<Response> => {
    try {
      return await fetch(url, buildInit())
    } catch (error: unknown) {
      if (retriesLeft > 0) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
        return fetchWithColdStartRetry(retriesLeft - 1)
      }
      throw error instanceof Error ? error : new Error(String(error))
    }
  }

  const response = await fetchWithColdStartRetry(1)
  if (response.status !== 401 || skipResetAuth || bearerToken !== undefined) return response

  // Expired but refreshable: get a new token and replay with it.
  if (!skipRefresh && (await refreshAccessTokenOnce(auth))) {
    const replay = await fetchWithColdStartRetry(1)
    if (replay.status !== 401) return replay
  }

  // The session is unrecoverable. Clear it, then — for a request that carried
  // credentials — retry once anonymously so public endpoints still resolve
  // (e.g. a shared flight opened after the session lapsed). The reset
  // reactively logs the user out; buildInit() omits the now-absent token.
  const wasAuthenticated = !unauthenticated && !isNull(auth.authHeader)
  auth.reset()
  account.reset()
  flights.reset()
  useFlightStore().reset()
  if (wasAuthenticated) {
    const anonymous = await fetchWithColdStartRetry(1)
    if (anonymous.status !== 401) return anonymous
  }

  // Auth-required endpoint with no usable session: leave the promise unsettled
  // so no stale handler runs against the torn-down session.
  return NEVER_SETTLES
}

export async function requestJSON<T>(args: RequestArgs): Promise<APIResponse<T>> {
  const response = await request(args)
  if (response.ok) {
    return new Ok({
      response,
      body: response.status === 204 ? undefined : ((await response.json()) as T),
    })
  }
  const parsed = apiErrorBodySchema.parse(await response.json())
  // Normalize Rodauth's ["field", "message"] tuple into { field: ["message"] }.
  const errors =
    parsed.errors ??
    (parsed['field-error'] ? { [parsed['field-error'][0]]: [parsed['field-error'][1]] } : undefined)
  return new Err({
    response,
    body: { errors, error: parsed.error },
  })
}
