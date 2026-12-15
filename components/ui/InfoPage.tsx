import React from "react";
import { Navbar } from "@/components/home/Navbar";
import { Footer } from "@/components/home/Footer";
import { TacticalGrid } from "@/components/ui/TacticalGrid";

// Shared layout for the plain text pages (About, Privacy, Terms) so they stay consistent.

export function InfoPage({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="relative min-h-screen bg-[#04070a] text-gray-200 overflow-x-hidden font-mono flex flex-col justify-between">
      <TacticalGrid />
      <Navbar />

      <article className="relative z-10 max-w-3xl w-full mx-auto px-6 py-12 flex-1 space-y-8">
        <header className="border-b border-white/[0.08] pb-6">
          <h1 className="text-2xl sm:text-3xl font-black tracking-wider text-white uppercase">{title}</h1>
          {subtitle && <p className="text-xs text-gray-400 mt-2">{subtitle}</p>}
        </header>

        <div className="space-y-8 text-sm text-gray-300 leading-relaxed">{children}</div>
      </article>

      <Footer />
    </main>
  );
}

export function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold text-cyan-400 uppercase tracking-wide">{title}</h2>
      {children}
    </section>
  );
}

export function InfoList({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc pl-5 space-y-2 text-gray-300 marker:text-cyan-500">{children}</ul>;
}

export function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
    >
      {children}
    </a>
  );
}
