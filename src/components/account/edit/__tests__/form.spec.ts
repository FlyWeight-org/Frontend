import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import Form from '../form.vue'
import { createTestingPinia } from '@pinia/testing'
import { useAccountStore } from '../../../../stores/modules/account'
import { Err, Ok } from 'ts-results'
import i18n from '../../../../i18n'
import { JWT } from '../../../../__tests__/util'

describe('form.vue', () => {
  const initialState = {
    auth: {
      JWT,
      refreshToken: null,
      loggingIn: false,
    },
    account: {
      currentPilot: {
        name: 'Sancho Sample',
        email: 'sancho@example.com',
        weightUnit: 'lb',
        passkeys: [],
      },
      currentPilotLoading: false,
      currentPilotError: null,
    },
  }

  describe('form', () => {
    it('handles success', async () => {
      const pinia = createTestingPinia({
        createSpy: vi.fn,
        initialState,
      })

      const wrapper = mount(Form, {
        global: {
          plugins: [pinia, i18n],
        },
      })

      const accountStore = useAccountStore(pinia)
      vi.mocked(accountStore.updateAccount).mockReturnValue(Promise.resolve(new Ok(undefined)))

      await wrapper.get('input[name="pilot[name]"]').setValue('New Name')
      await wrapper.get('form').trigger('submit')
      await wrapper.vm.$nextTick()

      expect(wrapper.get('p.success').text()).toEqual('Your account information has been changed.')
    })

    it('submits the selected weight unit', async () => {
      const pinia = createTestingPinia({
        createSpy: vi.fn,
        initialState,
      })

      const wrapper = mount(Form, {
        global: {
          plugins: [pinia, i18n],
        },
      })

      const accountStore = useAccountStore(pinia)
      vi.mocked(accountStore.updateAccount).mockReturnValue(Promise.resolve(new Ok(undefined)))

      await wrapper.get('select[name="pilot[weight_unit]"]').setValue('kg')
      await wrapper.get('form').trigger('submit')
      await wrapper.vm.$nextTick()

      expect(accountStore.updateAccount).toHaveBeenCalledWith(
        expect.objectContaining({ weight_unit: 'kg' }),
        '',
      )
    })

    it('asks for the current password only when the email changes', async () => {
      const pinia = createTestingPinia({
        createSpy: vi.fn,
        initialState,
      })

      const wrapper = mount(Form, {
        global: {
          plugins: [pinia, i18n],
        },
      })

      const accountStore = useAccountStore(pinia)
      vi.mocked(accountStore.updateAccount).mockReturnValue(Promise.resolve(new Ok(undefined)))

      expect(wrapper.find('input[name="pilot[current_password]"]').exists()).toBe(false)

      await wrapper.get('input[name="pilot[email]"]').setValue('new@example.com')
      await wrapper.get('input[name="pilot[current_password]"]').setValue('hunter2hunter2')
      await wrapper.get('form').trigger('submit')
      await wrapper.vm.$nextTick()

      expect(accountStore.updateAccount).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'new@example.com' }),
        'hunter2hunter2',
      )
    })

    it('handles invalid data', async () => {
      const pinia = createTestingPinia({
        createSpy: vi.fn,
        initialState,
      })

      const wrapper = mount(Form, {
        global: {
          plugins: [pinia, i18n],
        },
      })

      const accountStore = useAccountStore(pinia)
      vi.mocked(accountStore.updateAccount).mockReturnValue(
        Promise.resolve(
          new Err({
            email: ['must not be blank'],
          }),
        ),
      )

      await wrapper.get('input[name="pilot[name]"]').setValue('New Name')
      await wrapper.get('form').trigger('submit')
      await wrapper.vm.$nextTick()

      expect(wrapper.get('ul.error li').text()).toEqual('must not be blank')
    })

    it('handles errors', async () => {
      const pinia = createTestingPinia({
        createSpy: vi.fn,
        initialState,
      })

      const wrapper = mount(Form, {
        global: {
          plugins: [pinia, i18n],
        },
      })

      const accountStore = useAccountStore(pinia)
      vi.mocked(accountStore.updateAccount).mockReturnValue(Promise.reject(new Error('some error')))

      await wrapper.get('input[name="pilot[name]"]').setValue('New Name')
      await wrapper.get('form').trigger('submit')
      await wrapper.vm.$nextTick()

      expect(wrapper.get('p.error').text()).toEqual('some error')
    })
  })
})
