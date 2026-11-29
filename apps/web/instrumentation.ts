import * as Sentry from '@sentry/nextjs';

export function register() {
  // No DSN means local dev or CI: Sentry stays off.
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.SENTRY_DSN) {
    Sentry.init({ dsn: process.env.SENTRY_DSN, tracesSampleRate: 0 });
  }
}

export const onRequestError = Sentry.captureRequestError;
