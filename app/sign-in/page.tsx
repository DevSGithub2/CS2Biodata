import type { Metadata } from "next";
import React from "react";
import { InfoPage } from "@/components/ui/InfoPage";
import { SignInForm } from "@/components/auth/SignInForm";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to CS2BioData with Steam or with your email address.",
  // A sign-in form has nothing useful for search results.
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return (
    <InfoPage title="Sign in" subtitle="Use your Steam account, or an email address and password">
      <SignInForm />
    </InfoPage>
  );
}
