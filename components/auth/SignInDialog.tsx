"use client";
// Navbar "SIGN IN" button: opens the Steam sign-in popup over the current page (shadcn Dialog).
// The full /sign-in page still exists for direct links.
import React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SIGN_IN_SUBTITLE, SteamSignInPanel } from "./SignInForm";

export function SignInDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg bg-[#1a243d] border border-sky-500/30 px-3.5 py-1.5 text-xs font-bold text-sky-400 hover:bg-sky-500/20 hover:border-sky-400 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
        >
          <span className="tracking-widest">SIGN IN</span>
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader className="mt-2">
          <DialogTitle>Sign in</DialogTitle>
          <DialogDescription>{SIGN_IN_SUBTITLE}</DialogDescription>
        </DialogHeader>
        <SteamSignInPanel />
      </DialogContent>
    </Dialog>
  );
}
