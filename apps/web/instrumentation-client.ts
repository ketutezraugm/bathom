import * as Sentry from '@sentry/nextjs';

// A public DSN is the only reason for a NEXT_PUBLIC_ name; unset keeps the browser SDK off.
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN, tracesSampleRate: 0 });
}
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
