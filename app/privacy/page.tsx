import type { Metadata } from "next";
import React from "react";
import { InfoPage, InfoSection, InfoList, ExternalLink } from "@/components/ui/InfoPage";
import { CONTACT_URL } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy Policy",
  description: "What data CS2BioData collects, why, where it is stored and how to ask for removal.",
};

// The AdSense script in app/layout.tsx only loads when this is set, so the ads section
// below follows the real configuration.
const adsEnabled = Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID);

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy Policy" subtitle="Last updated: December 2026">
      <p>
        This page explains, in plain words, what CS2BioData stores and why. The short version: the site
        mostly shows public Steam and FACEIT data, and only stores a little extra if you sign in.
      </p>

      <InfoSection title="1. When you look up a player">
        <p>
          The SteamID, vanity name or profile link you type is sent to Steam to find the player. The
          result (public profile, bans, FACEIT stats, inventory and friends list) is saved in our
          database so repeat lookups are faster. It is updated the next time anyone looks up that
          player. This is public information that Steam and FACEIT already show to everyone.
        </p>
      </InfoSection>

      <InfoSection title="2. When you sign in with Steam">
        <p>
          Sign-in happens on Steam&apos;s own website. We never see your Steam password. Steam tells us
          your SteamID64, and we store:
        </p>
        <InfoList>
          <li>your SteamID64, Steam name, avatar and profile link;</li>
          <li>the time you last signed in.</li>
        </InfoList>
        <p>
          A signed cookie called <code className="text-cyan-300">cs2_session</code> keeps you signed in
          for up to 30 days. It is removed when you sign out.
        </p>
      </InfoSection>

      <InfoSection title="3. If you sync your match history">
        <p>
          This is optional. If you enter your Steam match history authentication code and a match share
          code, we store them with your SteamID so we can fetch your official matches. These codes only
          allow reading your CS2 match history; they do not give access to your Steam account. You can
          revoke the authentication code at any time from Steam Support (Counter-Strike 2 → match
          history authentication code).
        </p>
      </InfoSection>

      <InfoSection title="4. Premier rating bot">
        <p>
          If you add our bot as a Steam friend, it reads your CS2 profile from Valve&apos;s Game
          Coordinator (Premier rating and skill groups), saves the result and then removes you as a
          friend.
        </p>
      </InfoSection>

      <InfoSection title="5. Cookies and storage">
        <p>
          To stop abuse (for example, someone sending thousands of lookups), the site counts requests
          per visitor. It stores a one-way hash of your IP address, never the address itself, and
          deletes it automatically after at most 10 minutes.
        </p>
        <p>
          CS2BioData itself only uses the sign-in cookie described above. It does not use local storage
          or analytics trackers.
          {adsEnabled &&
            " Ads are shown by Google AdSense, which may set its own cookies to show and measure ads."}
        </p>
        {adsEnabled && (
          <p>
            You can turn off personalised ads in{" "}
            <ExternalLink href="https://adssettings.google.com">Google Ad Settings</ExternalLink>.
          </p>
        )}
      </InfoSection>

      <InfoSection title="6. Services we use">
        <InfoList>
          <li>Steam Web API, Steam Community and Valve&apos;s Game Coordinator: player data.</li>
          <li>FACEIT Data API: FACEIT stats.</li>
          <li>MongoDB Atlas: the database.</li>
          <li>Heroku: hosts the website and runs the Premier rating bot (keeps normal request logs, such as IP address).</li>
          <li>
            Sentry: error reports. When something breaks, technical details (page, browser, error) are
            sent so it can be fixed.
          </li>
          {adsEnabled && <li>Google AdSense: ads.</li>}
        </InfoList>
      </InfoSection>

      <InfoSection title="7. How long data is kept and how to remove it">
        <p>
          Stored data is not deleted automatically yet. To have your data removed (sign-in record,
          match history codes or cached profile), <ExternalLink href={CONTACT_URL}>open an issue on
          GitHub</ExternalLink> with your SteamID64 and it will be deleted.
        </p>
      </InfoSection>

      <InfoSection title="8. Changes">
        <p>If this policy changes, the date at the top of this page will be updated.</p>
      </InfoSection>
    </InfoPage>
  );
}
