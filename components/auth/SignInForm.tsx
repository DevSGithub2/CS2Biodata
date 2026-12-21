"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { EmailSignInSchema, EmailSignUpSchema, PASSWORD_MIN_LENGTH } from "@/lib/schemas";

type Mode = "sign-in" | "sign-up";

const INPUT_CLASS =
  "w-full bg-[#080d14] border border-cyan-950 text-gray-200 text-sm px-3 py-2 focus:outline-none focus:border-cyan-500/70 focus:ring-1 focus:ring-cyan-500/30 placeholder:text-gray-500";

// Validates the form with the shared zod schemas, then calls Better Auth.
// Returns an error message for the user, or null on success.
async function submitEmailForm(mode: Mode, form: FormData): Promise<string | null> {
  const values = Object.fromEntries(form);
  if (mode === "sign-up") {
    const parsed = EmailSignUpSchema.safeParse(values);
    if (!parsed.success) return parsed.error.issues[0].message;
    const { error } = await authClient.signUp.email(parsed.data);
    return error ? (error.message ?? "Could not create the account. Please try again.") : null;
  }

  const parsed = EmailSignInSchema.safeParse(values);
  if (!parsed.success) return parsed.error.issues[0].message;
  const { error } = await authClient.signIn.email(parsed.data);
  return error ? (error.message ?? "Could not sign in. Please try again.") : null;
}

export function SignInForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const message = await submitEmailForm(mode, new FormData(event.currentTarget));
      if (message) {
        setError(message);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  return (
    <div className="max-w-md space-y-8">
      {/* Steam: a full page navigation, because the API route redirects to Steam. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/api/auth/steam/login"
        className="flex w-full items-center justify-center gap-2 border border-sky-500/40 bg-[#1a243d] px-4 py-3 text-sm font-bold tracking-widest text-sky-300 transition hover:border-sky-400 hover:bg-sky-500/20"
      >
        SIGN IN WITH STEAM
      </a>

      <div className="flex items-center gap-3 text-xs text-gray-500" aria-hidden="true">
        <span className="h-px flex-1 bg-white/10" />
        OR USE EMAIL
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <div role="tablist" aria-label="Email sign-in options" className="grid grid-cols-2 border border-cyan-950">
        {(["sign-in", "sign-up"] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={mode === option}
            onClick={() => switchMode(option)}
            className={`py-2 text-xs font-bold uppercase tracking-wider transition ${
              mode === option ? "bg-cyan-950/60 text-cyan-300" : "text-gray-400 hover:text-gray-200"
            }`}
          >
            {option === "sign-in" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {mode === "sign-up" && (
          <label className="block space-y-1">
            <span className="text-xs text-gray-400">Display name</span>
            <input name="name" type="text" autoComplete="nickname" required className={INPUT_CLASS} />
          </label>
        )}
        <label className="block space-y-1">
          <span className="text-xs text-gray-400">Email</span>
          <input name="email" type="email" autoComplete="email" required className={INPUT_CLASS} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-gray-400">Password</span>
          <input
            name="password"
            type="password"
            autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
            required
            className={INPUT_CLASS}
          />
          {mode === "sign-up" && (
            <span className="text-[11px] text-gray-500">At least {PASSWORD_MIN_LENGTH} characters.</span>
          )}
        </label>

        {error && (
          <p role="alert" className="border border-red-800/80 bg-red-950/50 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full border border-cyan-500/50 bg-cyan-950/40 px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-cyan-300 transition hover:border-cyan-400 hover:bg-cyan-900/40 disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Please wait…" : mode === "sign-in" ? "Sign in" : "Create account"}
        </button>
      </form>

      <p className="text-xs text-gray-500">
        Email accounts can browse and compare players. Features tied to your own Steam account (like
        syncing your match history) need Steam sign-in.
      </p>
    </div>
  );
}
