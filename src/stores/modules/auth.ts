import { defineStore } from 'pinia'
import { clone, isNull, isNumber, isString } from 'lodash-es'
import { useLocalStorage } from '@vueuse/core'
import { z } from 'zod'
import type { APIResponse, AuthState, Errors } from '@/stores/types'
import config from '@/config'
import { pilotFromJSON, type PilotJSONDown, type SessionJSONDown } from '@/stores/coding'
import { Err, Ok, Result } from 'ts-results'
import { authorizationToken, request, requestJSON } from '@/stores/modules/root'
import { loadAPIResponseBodyOrReturnErrors } from '@/stores/utils'
import { useAccountStore } from '@/stores/modules/account'
import { useFlightsStore } from '@/stores/modules/flights'
import { useFlightStore } from '@/stores/modules/flight'
import { Consumer, createConsumer } from '@rails/actioncable'

const storedJWT = useLocalStorage('JWT', '')
const storedRefreshToken = useLocalStorage('refreshToken', '')

const jwtPayloadSchema = z.object({
  exp: z.union([z.string(), z.number()]).optional(),
  e: z.string(),
})

type JWTPayload = z.infer<typeof jwtPayloadSchema>

const initialState: AuthState = {
  JWT: null,
  refreshToken: null,
  loggingIn: false,
}

export const useAuthStore = defineStore('auth', {
  state: () => clone(initialState),

  getters: {
    JWTPayload: (state): JWTPayload | null =>
      state.JWT ? jwtPayloadSchema.parse(JSON.parse(atob(state.JWT.split('.')[1] ?? ''))) : null,

    JWTExpiresAt(): Date | null {
      if (isNull(this.JWTPayload)) return null
      const { exp } = this.JWTPayload
      if (isNumber(exp)) return new Date(exp * 1000)
      if (isString(exp)) return new Date(Number.parseInt(exp, 10) * 1000)
      return null
    },

    /** @return Whether a pilot is logged in for this session. */
    loggedIn(state): boolean {
      if (isNull(state.JWT)) return false
      if (isNull(this.JWTExpiresAt)) return false
      return this.JWTExpiresAt > new Date()
    },

    /** The email of the Pilot that's logged in, if any. */
    currentEmail(): string | null {
      const payload = this.JWTPayload
      if (isNull(payload)) return null
      return payload.e
    },

    actionCableConsumer(state): Consumer | null {
      if (isNull(state.JWT)) return null
      const queryString = new URLSearchParams({ jwt: state.JWT })
      const URL = `${config.actionCableURL}?${queryString.toString()}`
      return createConsumer(URL)
    },

    authHeader: (state) => (state.JWT ? `Bearer ${state.JWT}` : null),
  },

  actions: {
    reset() {
      this.actionCableConsumer?.disconnect()
      this.$patch(initialState)
    },

    initializeFromLocalStorage() {
      this.JWT = storedJWT.value === '' ? null : storedJWT.value
      this.refreshToken = storedRefreshToken.value === '' ? null : storedRefreshToken.value
    },

    saveToLocalStorage() {
      storedJWT.value = this.JWT ?? ''
      storedRefreshToken.value = this.refreshToken ?? ''
    },

    /**
     * Loads the stored session, renewing an expired access token when a
     * refresh token remains, so the first route sees whether the pilot is
     * logged in. A network failure keeps the stored tokens for a later request
     * to refresh.
     */
    async restoreSession() {
      this.initializeFromLocalStorage()
      if (this.loggedIn || !this.refreshToken) return
      if (await this.refreshAccessToken().catch(() => false)) this.saveToLocalStorage()
    },

    /**
     * Logs in a pilot account.
     *
     * @param session The login credentials.
     * @throws If an HTTP error occurred.
     */

    async logIn(session: SessionJSONDown): Promise<Result<void, Errors>> {
      const account = useAccountStore()
      const flights = useFlightsStore()

      this.loggingIn = true

      try {
        const response: APIResponse<PilotJSONDown> = await requestJSON({
          path: '/login',
          method: 'post',
          body: { ...session },
          unauthenticated: true,
          skipResetAuth: true,
        })
        const result = loadAPIResponseBodyOrReturnErrors(response)
        if (result.ok) {
          this.setTokens(response.val.response, result.val)
          account.setCurrentPilot(pilotFromJSON(result.val))
          flights.reset()
          return Ok.EMPTY
        }
        return new Err(result.val)
      } catch (error) {
        this.reset()
        account.reset()
        flights.reset()
        throw error
      } finally {
        this.loggingIn = false
      }
    },

    /**
     * Persists tokens from a login/signup response. The JWT is in the
     * Authorization header; the refresh token is in the body.
     */

    setTokens(response: Response, body: PilotJSONDown): void {
      const patch: Partial<AuthState> = { loggingIn: false }
      const JWT = authorizationToken(response) ?? body.access_token
      if (JWT) patch.JWT = JWT
      if (body.refresh_token) patch.refreshToken = body.refresh_token
      this.$patch(patch)
    },

    /**
     * Refreshes the access token using the stored refresh token.
     */

    async refreshAccessToken(): Promise<boolean> {
      const { refreshToken } = this
      if (!refreshToken || !this.JWT) return false

      // Rodauth's jwt-refresh route requires the current (possibly expired)
      // JWT in the Authorization header, which request() includes
      // automatically. skipRefresh stops a 401 here from recursing into
      // another refresh; skipResetAuth leaves the logout decision to the
      // caller, which resets only when this returns false.
      const response = await requestJSON<{ access_token: string; refresh_token: string }>({
        method: 'post',
        path: '/jwt-refresh',
        body: { refresh_token: refreshToken },
        skipResetAuth: true,
        skipRefresh: true,
      })
      if (!response.ok || !response.val.body) return false
      // A logout or new login while the refresh was in flight owns the tokens.
      if (this.refreshToken !== refreshToken) return false

      this.$patch({
        JWT: response.val.body.access_token,
        refreshToken: response.val.body.refresh_token,
      })
      return true
    },

    /**
     * Logs out the logged-in pilot. Local state is cleared first; revoking the
     * session on the server is best-effort.
     */

    async logOut(): Promise<void> {
      const account = useAccountStore()
      const flights = useFlightsStore()
      const flight = useFlightStore()

      const { JWT, refreshToken } = this
      const wasLoggedIn = this.loggedIn
      this.reset()
      account.reset()
      flights.reset()
      flight.reset()

      if (wasLoggedIn && JWT) {
        await request({
          method: 'post',
          path: '/logout',
          body: refreshToken ? { refresh_token: refreshToken } : {},
          bearerToken: JWT,
        }).catch(() => undefined)
      }
    },
  },
})
