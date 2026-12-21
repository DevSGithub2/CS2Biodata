import type { Metadata } from "next";
import React from "react";
import { Navbar } from "@/components/home/Navbar";
import { Footer } from "@/components/home/Footer";
import { TacticalGrid } from "@/components/ui/TacticalGrid";
import { SignInForm } from "@/components/auth/SignInForm";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to CS2BioData with your Steam account.",
  // A sign-in form has nothing useful for search results.
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return (
    <main className="relative min-h-screen bg-[#04070a] text-gray-200 overflow-x-hidden flex flex-col">
      <TacticalGrid />
      <Navbar />
      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-12">
        <SignInForm />
      </div>
      <Footer />
    </main>
  );
}
