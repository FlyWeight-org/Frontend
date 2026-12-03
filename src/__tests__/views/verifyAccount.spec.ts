import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { Ok, type Result } from 'ts-results'
import type { Errors } from '../../stores/types'
import { createMemoryHistory, createRouter } from 'vue-router'
import VerifyAccount from '../../views/home/verifyAccount.vue'
import { useAccountStore } from '../../stores/modules/account'
import i18n from '../../i18n'

async function mountVerifyAccount(verify: () => Promise<Result<void, Errors>>) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/verify-account', name: 'verifyAccount', component: VerifyAccount },
      { path: '/flights', name: 'flightsList', component: { template: '<div />' } },
    ],
  })
  await router.push({ name: 'verifyAccount', query: { key: 'abc' } })
  await router.isReady()

  const pinia = createTestingPinia({ createSpy: vi.fn, stubActions: true })
  const accountStore = useAccountStore(pinia)
  vi.mocked(accountStore.verifyAccount).mockImplementation(verify)

  const wrapper = mount(VerifyAccount, { global: { plugins: [pinia, i18n, router] } })
  return { wrapper, router, accountStore }
}

async function submitPasswords(
  wrapper: Awaited<ReturnType<typeof mountVerifyAccount>>['wrapper'],
  password: string,
  confirmation: string,
) {
  await wrapper.get('input[name="pilot[password]"]').setValue(password)
  await wrapper.get('input[name="pilot[password_confirmation]"]').setValue(confirmation)
  await wrapper.get('form').trigger('submit')
  await flushPromises()
}

describe('verifyAccount.vue', () => {
  it('submits the key and chosen password, then lands on the flights list', async () => {
    const { wrapper, accountStore, router } = await mountVerifyAccount(() =>
      Promise.resolve(Ok.EMPTY),
    )

    await submitPasswords(wrapper, 'supersecret', 'supersecret')

    expect(accountStore.verifyAccount).toHaveBeenCalledWith('abc', 'supersecret')
    expect(router.currentRoute.value.name).toBe('flightsList')
  })

  it('does not submit mismatched passwords', async () => {
    const { wrapper, accountStore } = await mountVerifyAccount(() => Promise.resolve(Ok.EMPTY))

    await submitPasswords(wrapper, 'supersecret', 'different')

    expect(accountStore.verifyAccount).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Passwords do not match.')
  })

  it('shows an invalid key error', async () => {
    const { wrapper, router } = await mountVerifyAccount(() =>
      Promise.reject(new Error('There was an error verifying your account')),
    )

    await submitPasswords(wrapper, 'supersecret', 'supersecret')

    expect(wrapper.get('[data-testid="verify-account-failure"]').text()).toEqual(
      'Verification failed: There was an error verifying your account.',
    )
    expect(router.currentRoute.value.name).toBe('verifyAccount')
  })
})
