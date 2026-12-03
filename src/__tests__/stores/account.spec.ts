import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import config from '../../config'
import { useAccountStore } from '../../stores/modules/account'
import { useAuthStore } from '../../stores/modules/auth'

describe('account store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  describe('signUp', () => {
    it('does not set tokens or pilot on success', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({}), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      vi.stubGlobal('fetch', fetchMock)

      const account = useAccountStore()
      const auth = useAuthStore()
      const result = await account.signUp({
        login: 'sancho@example.com',
        name: 'Sancho',
        weight_unit: 'lb',
        locale: 'en',
        turnstile_token: 'test-token',
      })

      expect(result.ok).toBe(true)
      expect(auth.JWT).toBeNull()
      expect(account.currentPilot).toBeNull()
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/signup'),
        expect.objectContaining({ method: 'post' }),
      )
    })

    it('returns validation errors on 422', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(
          new Response(JSON.stringify({ errors: { login: ['is taken'] } }), {
            status: 422,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
      )

      const account = useAccountStore()
      const result = await account.signUp({
        login: 'sancho@example.com',
        name: 'Sancho',
        weight_unit: 'lb',
        locale: 'en',
        turnstile_token: 'test-token',
      })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.val).toEqual({ login: ['is taken'] })
      }
    })
  })

  describe('verifyAccount', () => {
    it('POSTs the key and password to /verify-account and logs the pilot in', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            name: 'Sancho',
            email: 'sancho@example.com',
            passkeys: [],
            refresh_token: 'refresh',
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json', Authorization: 'jwt-token' },
          },
        ),
      )
      vi.stubGlobal('fetch', fetchMock)

      const account = useAccountStore()
      const auth = useAuthStore()
      const result = await account.verifyAccount('the-key', 'hunter2hunter2')

      expect(result.ok).toBe(true)
      expect(fetchMock).toHaveBeenCalledWith(
        `${config.APIURL}/verify-account`,
        expect.objectContaining({
          method: 'post',
          body: JSON.stringify({ key: 'the-key', password: 'hunter2hunter2' }),
        }),
      )
      expect(auth.JWT).toBe('jwt-token')
      expect(auth.refreshToken).toBe('refresh')
      expect(account.currentPilot?.email).toBe('sancho@example.com')
    })

    it('returns validation errors when the key is invalid', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(
          new Response(JSON.stringify({ 'field-error': ['key', 'is invalid'] }), {
            status: 422,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
      )

      const account = useAccountStore()
      const result = await account.verifyAccount('bad-key', 'hunter2hunter2')

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.val).toEqual({ key: ['is invalid'] })
      }
    })
  })

  describe('updateAccount', () => {
    const json = (status: number, body: unknown) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      })
    const pilot = {
      name: 'Sancho',
      email: 'sancho@example.com',
      weight_unit: 'kg' as const,
      locale: 'en' as const,
    }

    function accountWithPilot() {
      const account = useAccountStore()
      account.currentPilot = {
        name: 'Sancho',
        email: 'sancho@example.com',
        weightUnit: 'lb',
        locale: 'en',
        passkeys: [],
      }
      return account
    }

    it('PATCHes the profile without the email when the email is unchanged', async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValue(json(200, { ...pilot, passkeys: [], locale: 'en' }))
      vi.stubGlobal('fetch', fetchMock)

      const result = await accountWithPilot().updateAccount(pilot)

      expect(result.ok).toBe(true)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      expect(fetchMock).toHaveBeenCalledWith(
        `${config.APIURL}/account`,
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({
            pilot: { name: 'Sancho', weight_unit: 'kg', locale: 'en' },
          }),
        }),
      )
    })

    it('changes the email through /change-login with the current password first', async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(json(200, {}))
        .mockResolvedValueOnce(
          json(200, { ...pilot, email: 'new@example.com', passkeys: [], locale: 'en' }),
        )
      vi.stubGlobal('fetch', fetchMock)

      const account = accountWithPilot()
      const result = await account.updateAccount(
        { ...pilot, email: 'new@example.com' },
        'hunter2hunter2',
      )

      expect(result.ok).toBe(true)
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        `${config.APIURL}/change-login`,
        expect.objectContaining({
          method: 'post',
          body: JSON.stringify({ login: 'new@example.com', password: 'hunter2hunter2' }),
        }),
      )
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        `${config.APIURL}/account`,
        expect.objectContaining({ method: 'PATCH' }),
      )
      expect(account.currentPilot?.email).toBe('new@example.com')
    })

    it('reports a rejected email change under the form field and skips the PATCH', async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValue(json(422, { 'field-error': ['password', 'invalid password'] }))
      vi.stubGlobal('fetch', fetchMock)

      const result = await accountWithPilot().updateAccount(
        { ...pilot, email: 'new@example.com' },
        'wrong',
      )

      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.val).toEqual({ current_password: ['invalid password'] })
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('keeps a changed email when the rest of the profile fails to save', async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(json(200, {}))
        .mockResolvedValueOnce(json(422, { errors: { name: ["can't be blank"] } }))
      vi.stubGlobal('fetch', fetchMock)

      const account = accountWithPilot()
      const result = await account.updateAccount(
        { ...pilot, name: '', email: 'new@example.com' },
        'hunter2hunter2',
      )

      expect(result.ok).toBe(false)
      expect(account.currentPilot?.email).toBe('new@example.com')
    })
  })
})
