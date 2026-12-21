// Steam sign-in content (button + notes), used by the /sign-in page and the Navbar popup.
// Steam is the only way to sign in (our own OpenID route, lib/session.ts).
import React from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { ProfileLookupForm } from "./ProfileLookupForm";

function SteamIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-[#04070a]" aria-hidden="true">
      <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z" />
    </svg>
  );
}

export const SIGN_IN_SUBTITLE = "Use your Steam account. We never see your Steam password.";

export function SteamSignInPanel() {
  return (
    <>
      {/* A full page navigation, because the API route redirects to Steam. */}
      <a
        href="/api/auth/steam/login"
        className="mt-8 flex w-full items-center justify-center gap-3 rounded-lg bg-cyan-400 px-4 py-3.5 text-sm font-black text-[#04070a] shadow-[0_8px_24px_rgba(34,211,238,0.25)] transition hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
      >
        <SteamIcon />
        Continue with Steam
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </a>

      <div className="my-7 flex items-center gap-4 text-[11px] font-mono tracking-[0.2em] text-gray-500" aria-hidden="true">
        <span className="h-px flex-1 bg-white/10" />
        OR
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <ProfileLookupForm />

      <ul className="mt-7 space-y-2 border-t border-white/[0.08] pt-6 text-xs text-gray-400">
        <li>• You sign in on Steam&apos;s own website, then come back here.</li>
        <li>• We only receive your public SteamID, name and avatar.</li>
        <li>• Signing in opens your own player profile with one click.</li>
      </ul>
    </>
  );
}

// Full-page version for /sign-in (direct links, or when JavaScript is off).
export function SignInForm() {
  return (
    <div className="relative w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#090b10]/95 p-6 sm:p-9 shadow-[0_24px_80px_rgba(0,0,0,0.7)] backdrop-blur">
      <Link
        href="/"
        aria-label="Close and go back to the home page"
        className="absolute right-4 top-4 rounded-md p-1 text-gray-500 transition hover:text-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
      >
        <X className="h-5 w-5" />
      </Link>

      <div className="mt-2 text-center">
        <h1 className="text-xl font-black tracking-wider text-white uppercase font-mono">Sign in</h1>
        <p className="mt-2 text-sm text-gray-400">{SIGN_IN_SUBTITLE}</p>
      </div>
      <SteamSignInPanel />
    </div>
  );
}
