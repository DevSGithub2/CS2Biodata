import Form from "next/form";
import { ArrowRightLeft } from "lucide-react";

// The two-player search form. next/form turns the submit into /compare?a=...&b=... with
// client-side navigation (and still works as a normal form without JavaScript), so every
// comparison has a shareable URL.

const INPUT_CLASS =
  "w-full min-w-0 bg-[#05080c] border border-cyan-900/70 px-3 py-3 text-sm text-gray-100 placeholder-gray-500 font-mono transition-colors focus:border-cyan-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

function PlayerInput({ name, label, defaultValue }: { name: "a" | "b"; label: string; defaultValue?: string }) {
  return (
    <div className="flex-1 min-w-0 space-y-1.5">
      <label htmlFor={`compare-${name}`} className="block text-[11px] font-bold uppercase tracking-widest text-gray-400">
        {label}
      </label>
      <input
        id={`compare-${name}`}
        name={name}
        type="text"
        required
        maxLength={200}
        defaultValue={defaultValue}
        placeholder="SteamID64, vanity name or profile URL"
        className={INPUT_CLASS}
      />
    </div>
  );
}

export function CompareForm({ a, b }: { a?: string; b?: string }) {
  return (
    <Form action="/compare" className="w-full rounded-xl border border-white/[0.08] bg-[#070b12]/95 p-4 sm:p-5">
      <div className="flex flex-col md:flex-row md:items-end gap-3 md:gap-4">
        <PlayerInput name="a" label="Player A" defaultValue={a} />
        <span aria-hidden="true" className="hidden md:flex pb-3 text-cyan-500">
          <ArrowRightLeft className="w-5 h-5" />
        </span>
        <PlayerInput name="b" label="Player B" defaultValue={b} />
        <button
          type="submit"
          className="shrink-0 bg-cyan-400 hover:bg-cyan-300 text-black font-black text-sm px-6 py-3 tracking-widest uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          Compare
        </button>
      </div>
    </Form>
  );
}
