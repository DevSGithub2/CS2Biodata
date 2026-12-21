import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const adsEnabled = Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID);

// Third-party origins Google AdSense needs (script, ad iframes, reporting). Only added when ads are on.
const ADSENSE_SOURCES = [
  "https://*.googlesyndication.com",
  "https://*.doubleclick.net",
  "https://*.google.com",
  "https://*.adtrafficquality.google",
  "https://*.googletagservices.com",
  "https://*.gstatic.com",
];
// Sentry's ingest address depends on the account's data region (this project is in the EU: .de).
const SENTRY_SOURCES = ["https://*.ingest.sentry.io", "https://*.ingest.us.sentry.io", "https://*.ingest.de.sentry.io"];
const ads = adsEnabled ? ADSENSE_SOURCES : [];

// Content-Security-Policy: tells the browser which sources it may load scripts, frames and
// connections from, so injected code can't pull in scripts from other sites or send data
// to them. This is the "without nonces" variant from the Next.js CSP guide: it keeps pages
// static, at the cost of allowing inline scripts ('unsafe-inline'), which Next.js needs
// without a per-request nonce. React only needs 'unsafe-eval' in development.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${ads.join(" ")}`,
  "style-src 'self' 'unsafe-inline'",
  // Avatars, skins, flags and map art come from many CDNs; images can't run code.
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${[...SENTRY_SOURCES, ...ads].join(" ")}`,
  `frame-src ${ads.length ? ads.join(" ") : "'none'"}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
]
  .map((directive) => directive.replace(/\s+/g, " ").trim())
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Clickjacking: no site may show these pages inside an iframe (older browsers use this header,
  // newer ones use frame-ancestors above).
  { key: "X-Frame-Options", value: "DENY" },
  // Browsers must trust the Content-Type we send instead of guessing (blocks "sniffing" attacks).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites only see our domain in the Referer header, never full URLs with SteamIDs.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site never needs these browser features, so nothing embedded can ask for them.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  // HTTPS only for 2 years, including subdomains (browsers ignore this on http://localhost).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework in an "X-Powered-By: Next.js" header.
  poweredByHeader: false,

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },

  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "cs2biotdata.me" }],
        destination: "https://www.cs2biotdata.me/:path*",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      // Steam serves avatars from several CDN subdomains (avatars., avatars.akamai., avatars.cloudflare. ...)
      { protocol: "https", hostname: "**.steamstatic.com" },
      { protocol: "https", hostname: "steamcdn-a.akamaihd.net" },
    ],
  },
};

export default nextConfig;
