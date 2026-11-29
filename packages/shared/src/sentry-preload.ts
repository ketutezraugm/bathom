import * as Sentry from '@sentry/node';

// Loaded with `node --import` so worker entry files stay untouched; no DSN keeps it off.
if (process.env.SENTRY_DSN) Sentry.init({ dsn: process.env.SENTRY_DSN, tracesSampleRate: 0 });
