<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FlightsIndex from '../flights/index.vue'
import Welcome from '../../components/home/welcome.vue'
import { useAuthStore } from '@/stores/modules/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

/** Confirming an email change works whether or not the pilot is logged in. */
const servesLoggedInPilots = () => route.name === 'verifyLoginChange'

onMounted(async () => {
  if (authStore.loggedIn && !servesLoggedInPilots()) await router.replace({ name: 'flightsList' })
})
</script>

<template>
  <FlightsIndex v-if="authStore.loggedIn" />
  <Welcome v-else />
</template>
