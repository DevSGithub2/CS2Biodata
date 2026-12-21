"use client";

import React from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle } from "lucide-react";

// The Steam callback redirects to "/?error=auth_failed" when a login can't be verified.
// Reading the query string on the client keeps the home page itself static.
export function LoginErrorNotice() {
  const searchParams = useSearchParams();
  if (searchParams.get("error") !== "auth_failed") return null;

  return (
    <div
      role="alert"
      className="mt-6 flex w-full max-w-2xl items-start gap-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-left text-sm text-rose-200"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>Steam sign-in could not be verified. Please try signing in again.</p>
    </div>
  );
}
