import { AlertTriangle, SearchX, Users } from "lucide-react";

// Shown on /compare instead of the result: the intro text, or why a comparison failed.

type CompareMessageKind = "intro" | "not_found" | "error";

const ICONS = {
  intro: <Users className="w-9 h-9 text-cyan-400" aria-hidden="true" />,
  not_found: <SearchX className="w-9 h-9 text-amber-400" aria-hidden="true" />,
  error: <AlertTriangle className="w-9 h-9 text-rose-500" aria-hidden="true" />,
};

interface CompareMessageProps {
  kind: CompareMessageKind;
  title: string;
  children: React.ReactNode;
}

export function CompareMessage({ kind, title, children }: CompareMessageProps) {
  return (
    <div
      role={kind === "intro" ? undefined : "alert"}
      className="py-12 flex flex-col items-center justify-center gap-3 text-center max-w-lg mx-auto px-4"
    >
      {ICONS[kind]}
      <h2 className="text-base font-bold uppercase tracking-wider text-white">{title}</h2>
      <div className="text-sm text-gray-400 space-y-2">{children}</div>
    </div>
  );
}
