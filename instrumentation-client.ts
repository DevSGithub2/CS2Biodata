// Runs in the browser before the app becomes interactive (Next.js 16 file convention).
// It used to be sentry.client.config.ts, which Next.js 16 never loads, so browser errors
// were not reported. With no NEXT_PUBLIC_SENTRY_DSN (e.g. local dev) Sentry stays switched off.
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  // Trace 10% of page loads: enough to spot slow pages without using up Sentry's free quota.
  tracesSampleRate: 0.1,
});

// Lets Sentry time client-side navigations between pages.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
