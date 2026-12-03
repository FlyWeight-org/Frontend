import '@/zodConfig'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import * as Sentry from '@sentry/vue'

import App from './App.vue'
import router from './router'
import i18n, { initLocale } from '@/i18n'
import { recoverFromPreloadErrors } from '@/utils/preloadRecovery'
import { useAuthStore } from '@/stores/modules/auth'

import '@fontsource/bricolage-grotesque/400.css'
import '@fontsource/bricolage-grotesque/700.css'
import '@fontsource/bricolage-grotesque/800.css'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import '@fontsource/dm-sans/600.css'

import 'normalize.css'
import './styles/_tokens.scss'
import './styles/base.scss'
import './styles/forms.scss'
import './styles/layout.scss'
import './styles/nav.scss'

// eslint-disable-next-line @typescript-eslint/no-unsafe-argument
const app = createApp(App)

/**
 * Drops the raw route-query attributes the Vue router instrumentation adds to
 * spans (they can carry reset and verification keys); `url.full` keeps the
 * query with sensitive values filtered by the SDK.
 */
function withoutRouteQueryAttributes<T extends { attributes?: Record<string, unknown> }>(
  span: T,
): T {
  if (!span.attributes) return span
  span.attributes = Object.fromEntries(
    Object.entries(span.attributes).filter(([name]) => !name.startsWith('query.')),
  )
  return span
}

const sentryDSN = import.meta.env.VITE_SENTRY_DSN || ''
if (sentryDSN) {
  Sentry.init({
    app,
    dsn: sentryDSN,
    release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
    environment: import.meta.env.PROD ? 'production' : 'development',
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: {
        request: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
        response: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
      },
      httpBodies: [],
      urlQueryParams: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
      genAI: { inputs: false, outputs: false },
      databaseQueryData: false,
      graphQL: { document: false, variables: false },
    },
    integrations: [
      Sentry.vueIntegration({ tracingOptions: { trackComponents: true } }),
      Sentry.browserTracingIntegration({ router }),
    ],
    // no replayIntegration, no createSentryPiniaPlugin
    tracesSampleRate: 1.0,

    beforeSendSpan: withoutRouteQueryAttributes,

    beforeSend(event) {
      // Don't report internal server errors from the API to Sentry
      // These are already being tracked on the backend
      const errorMessage = event.exception?.values?.[0]?.value
      if (
        errorMessage === 'An internal error has occurred.' ||
        errorMessage === 'Internal Server Error' ||
        errorMessage?.includes('internal error')
      ) {
        return null // Prevents this error from being sent to Sentry
      }
      return event
    },
  })
}

const pinia = createPinia()
app.use(pinia)
app.use(router)
app.use(i18n)

recoverFromPreloadErrors()

// Global Vue error handler — forwards uncaught component errors to Sentry
// when configured. In dev, Vue's own warnings will surface in the console.
app.config.errorHandler = (err, _instance, info) => {
  if (sentryDSN) {
    Sentry.captureException(err, {
      tags: { source: 'vue.errorHandler' },
      extra: { componentInfo: info },
    })
  }
}

// Resolve the stored/browser locale (and lazily load its message catalog) and restore the
// stored session before the first paint, so the UI never flashes the fallback language and
// the first route knows whether the pilot is logged in.
void Promise.allSettled([initLocale(), useAuthStore(pinia).restoreSession()]).then(() => {
  app.mount('#app')
})

/**
 * Installs the Workbox service worker that backs offline use.
 *
 * A failed registration costs offline caching and nothing else, so the
 * rejection is logged rather than left to surface as an unhandled error.
 */
function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return

  window.addEventListener('load', () => {
    const swURL = `${import.meta.env.BASE_URL}sw.js`
    navigator.serviceWorker
      .register(swURL, { scope: import.meta.env.BASE_URL })
      .catch((error: unknown) => {
        Sentry.logger.warn('Service worker registration failed', {
          reason: error instanceof Error ? error.message : String(error),
        })
      })
  })
}

// Only a production build emits `sw.js`.
if (import.meta.env.PROD) registerServiceWorker()
