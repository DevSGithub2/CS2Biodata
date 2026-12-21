import Script from "next/script";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { IS_PRODUCTION_SITE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});


// Defaults for every page. Pages override title/description and set their own canonical URL
// (a canonical here would be inherited by every page and point them all at the home page).
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // robots.txt only asks crawlers not to visit; this "noindex" tag also keeps a test copy's
  // pages out of search results if someone links to them.
  ...(IS_PRODUCTION_SITE ? {} : { robots: { index: false, follow: false } }),
  title: {
    default: `${SITE_NAME}: CS2 Player Lookup`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME}: CS2 Player Lookup`,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME}: CS2 Player Lookup`,
    description: SITE_DESCRIPTION,
  },
  // NEXT_PUBLIC_ vars must be read as literal process.env.X so Next.js can inline them.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
  icons: {
    icon: "/icon.svg?v=3",
    shortcut: "/icon.svg?v=3",
    apple: "/icon.svg?v=3",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">

        {process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID && (
          <Script
            id="google-adsense"
            strategy="afterInteractive"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID}`}
            crossOrigin="anonymous"
          />
        )}{children}</body>
    </html>
  );
}
