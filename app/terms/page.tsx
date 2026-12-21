import type { Metadata } from "next";
import React from "react";
import { InfoPage, InfoSection, InfoList, ExternalLink } from "@/components/ui/InfoPage";
import { CONTACT_URL } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/terms" },
  title: "Terms of Service",
  description: "The simple rules for using CS2BioData.",
};

export default function TermsPage() {
  return (
    <InfoPage title="Terms of Service" subtitle="Last updated: December 2026">
      <p>By using CS2BioData you agree to these terms. They are kept short on purpose.</p>

      <InfoSection title="1. What this site is">
        <p>
          CS2BioData is a free, independent tool that shows public Counter-Strike 2 player information
          from Steam and FACEIT. It is provided for information and fun.
        </p>
      </InfoSection>

      <InfoSection title="2. Not affiliated with Valve or FACEIT">
        <p>
          Counter-Strike, Counter-Strike 2, Steam and related logos are trademarks of Valve
          Corporation. FACEIT is a trademark of its owner. CS2BioData is not affiliated with, endorsed
          by or sponsored by either of them.
        </p>
      </InfoSection>

      <InfoSection title="3. Accuracy of data">
        <p>
          Data comes from third-party services and can be missing, delayed (cached for a few minutes)
          or wrong. Item prices are Steam Community Market estimates, not offers. Don&apos;t rely on
          this site for trading, buying accounts or any important decision.
        </p>
      </InfoSection>

      <InfoSection title="4. Fair use">
        <p>Please don&apos;t:</p>
        <InfoList>
          <li>scrape the site or send large numbers of automated requests;</li>
          <li>try to break, overload or get around the site&apos;s security;</li>
          <li>use information from this site to harass or target other players.</li>
        </InfoList>
        <p>Access may be limited or blocked for anyone who does.</p>
      </InfoSection>

      <InfoSection title="5. Your account">
        <p>
          Signing in uses your Steam account. If you add a match history authentication code, you can
          revoke it at any time from Steam Support.
        </p>
      </InfoSection>

      <InfoSection title="6. No warranty">
        <p>
          The site is provided &quot;as is&quot;, without guarantees that it will be available,
          error-free or accurate. Features can change or be removed at any time. To the extent the
          law allows, CS2BioData is not responsible for losses caused by using it.
        </p>
      </InfoSection>

      <InfoSection title="7. Changes and contact">
        <p>
          These terms may be updated; the date at the top shows the latest version. Questions?{" "}
          <ExternalLink href={CONTACT_URL}>Open an issue on GitHub</ExternalLink>.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
