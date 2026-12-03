<script setup lang="ts">
import { reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { isArray } from 'lodash-es'
import { Err } from 'ts-results'
import config from '@/config'
import Field from '@/components/field.vue'
import useFormErrorHandling from '@/composables/useFormErrorHandling'
import { useAccountStore } from '@/stores/modules/account'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const accountStore = useAccountStore()

function verifyAccountKey(): string {
  if (isArray(route.query.key)) return route.query.key[0] ?? ''
  return route.query.key ?? ''
}

const form = reactive({
  password: '',
  confirmation: '',
})
const URL = `${config.APIURL}/verify-account`
const { submitHandler, errors, error, isProcessing } = useFormErrorHandling(
  async () => {
    if (form.password !== form.confirmation) {
      return new Err({ password_confirmation: [t('home.verifyAccount.mismatch')] })
    }
    return accountStore.verifyAccount(verifyAccountKey(), form.password)
  },
  async () => {
    await router.push({ name: 'flightsList' })
  },
)
</script>

<template>
  <div class="card auth-card">
    <h2>{{ t('home.verifyAccount.title') }}</h2>
    <p>{{ t('home.verifyAccount.intro') }}</p>
    <form method="post" :action="URL" @submit.prevent="submitHandler">
      <field
        v-model="form.password"
        type="password"
        object="pilot"
        field="password"
        :label="t('pilot.password')"
        :errors="errors"
        required
        autocomplete="new-password"
        data-testid="verify-account-password"
      />

      <field
        v-model="form.confirmation"
        type="password"
        object="pilot"
        field="password_confirmation"
        :label="t('pilot.password_confirmation')"
        :errors="errors"
        required
        autocomplete="new-password"
        data-testid="verify-account-password-confirmation"
      />

      <fieldset class="actions">
        <input
          type="submit"
          name="commit"
          :value="t('home.verifyAccount.button')"
          :class="{ processing: isProcessing }"
          data-testid="verify-account-submit"
        />
      </fieldset>
    </form>

    <p v-if="error" class="error" data-testid="verify-account-failure">
      {{ t('home.verifyAccount.failure', { error }) }}
    </p>
  </div>
</template>

<style scoped lang="scss">
.auth-card {
  padding: 24px;
  text-align: left;
}
</style>
