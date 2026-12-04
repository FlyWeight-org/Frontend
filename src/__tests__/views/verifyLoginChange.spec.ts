import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { Err, Ok, type Result } from 'ts-results'
import type { Errors } from '../../stores/types'
import { createMemoryHistory, createRouter } from 'vue-router'
import VerifyLoginChange from '../../views/home/verifyLoginChange.vue'
import { useAccountStore } from '../../stores/modules/account'
import i18n from '../../i18n'

async function mountVerifyLoginChange(verify: () => Promise<Result<void, Errors>>) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/verify-login-change', name: 'verifyLoginChange', component: VerifyLoginChange },
    ],
  })
  await router.push({ name: 'verifyLoginChange', query: { key: 'abc' } })
  await router.isReady()

  const pinia = createTestingPinia({ createSpy: vi.fn, stubActions: true })
  const accountStore = useAccountStore(pinia)
  vi.mocked(accountStore.verifyLoginChange).mockImplementation(verify)

  const wrapper = mount(VerifyLoginChange, { global: { plugins: [pinia, i18n, router] } })
  return { wrapper, accountStore }
}

describe('verifyLoginChange.vue', () => {
  it('submits the emailed key and confirms the change', async () => {
    const { wrapper, accountStore } = await mountVerifyLoginChange(() => Promise.resolve(Ok.EMPTY))

    expect(accountStore.verifyLoginChange).not.toHaveBeenCalled()
    await wrapper.get('[data-testid="verify-login-change-confirm"]').trigger('click')
    await flushPromises()

    expect(accountStore.verifyLoginChange).toHaveBeenCalledWith('abc')
    expect(wrapper.get('[data-testid="verify-login-change-success"]').text()).toContain(
      'Your email address has been updated.',
    )
  })

  it('shows why an invalid key was refused', async () => {
    const { wrapper } = await mountVerifyLoginChange(() =>
      Promise.resolve(new Err({ key: ['invalid key'] })),
    )

    await wrapper.get('[data-testid="verify-login-change-confirm"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="verify-login-change-failure"]').text()).toBe(
      'Couldn’t confirm your new email: invalid key.',
    )
  })
})
