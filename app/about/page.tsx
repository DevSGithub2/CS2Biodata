import type { Metadata } from "next";
import React from "react";
import { InfoPage, InfoSection, InfoList, ExternalLink } from "@/components/ui/InfoPage";
import { CONTACT_URL, SOURCE_REPO_URL } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: "About",
  description: "What CS2BioData shows, where the data comes from and how the site works.",
};

export default function AboutPage() {
  return (
    <InfoPage title="About CS2BioData" subtitle="A free Counter-Strike 2 player lookup">
      <p>
        CS2BioData lets you look up any Counter-Strike 2 player by SteamID64, Steam vanity name or
        profile link, and see their public Steam and FACEIT information on one page.
      </p>

      <InfoSection title="What you can see">
        <InfoList>
          <li>Steam profile: name, avatar, Steam level, account age and country.</li>
          <li>VAC and game ban status.</li>
          <li>Premier rating and Competitive skill groups per map (see below for how this works).</li>
          <li>FACEIT level, Elo, lifetime stats and recent FACEIT matches.</li>
          <li>CS2 inventory with Steam Community Market price estimates.</li>
          <li>Steam friends list, with a ban check for each friend.</li>
        </InfoList>
      </InfoSection>

      <InfoSection title="Where the data comes from">
        <InfoList>
          <li>
            <strong className="text-gray-100">Steam Web API and Steam Community</strong>: profile,
            bans, friends, inventory and market prices. Private profiles hide most of this.
          </li>
          <li>
            <strong className="text-gray-100">Valve&apos;s Game Coordinator</strong>: Premier rating and
            skill groups. Steam only shares these with friends, so a bot account accepts your friend
            request, reads your CS2 profile once and then removes you as a friend.
          </li>
          <li>
            <strong className="text-gray-100">FACEIT Data API</strong>: FACEIT level, Elo and match
            stats.
          </li>
        </InfoList>
        <p>
          To stay within API limits, results are cached for about 5–10 minutes, so very recent changes
          can take a few minutes to appear.
        </p>
      </InfoSection>

      <InfoSection title="How it is built">
        <p>
          The site is a Next.js (React + TypeScript) app hosted on Heroku. Its API routes call Steam and
          FACEIT on the server, and MongoDB stores signed-in users, cached profiles and match data. A
          separate background worker, also on Heroku, talks to Valve&apos;s Game Coordinator.
        </p>
      </InfoSection>

      <InfoSection title="Who runs it">
        <p>
          CS2BioData is an independent personal project. It is not affiliated with, endorsed by or
          sponsored by Valve Corporation or FACEIT. The source code is on{" "}
          <ExternalLink href={SOURCE_REPO_URL}>GitHub</ExternalLink>. Found a bug or wrong data?{" "}
          <ExternalLink href={CONTACT_URL}>Open an issue</ExternalLink>.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
