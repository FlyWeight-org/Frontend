<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { isArray } from 'lodash-es'
import { useAccountStore } from '@/stores/modules/account'
import { errorToString, notifySentry } from '@/utils/errors'

const { t } = useI18n()
const route = useRoute()
const accountStore = useAccountStore()

type State = 'pending' | 'success' | 'failure'

const state = ref<State>('pending')
const errorText = ref<string | null>(null)

function verifyLoginChangeKey(): string {
  if (isArray(route.query.key)) return route.query.key[0] ?? ''
  return route.query.key ?? ''
}

onMounted(async () => {
  try {
    const result = await accountStore.verifyLoginChange(verifyLoginChangeKey())
    if (result.ok) {
      state.value = 'success'
    } else {
      state.value = 'failure'
      errorText.value = Object.values(result.val).flat().join(', ')
    }
  } catch (err) {
    notifySentry(err, 'verifyLoginChange.vue')
    state.value = 'failure'
    errorText.value = errorToString(err)
  }
})
</script>

<template>
  <div class="card auth-card">
    <h2>{{ t('home.verifyLoginChange.title') }}</h2>

    <p v-if="state === 'pending'" data-testid="verify-login-change-pending">
      {{ t('home.verifyLoginChange.pending') }}
    </p>
    <p v-else-if="state === 'success'" class="success" data-testid="verify-login-change-success">
      {{ t('home.verifyLoginChange.success') }}
    </p>
    <p v-else class="error" data-testid="verify-login-change-failure">
      {{ t('home.verifyLoginChange.failure', { error: errorText }) }}
    </p>
  </div>
</template>

<style scoped lang="scss">
.auth-card {
  padding: 24px;
  text-align: left;
}
</style>
