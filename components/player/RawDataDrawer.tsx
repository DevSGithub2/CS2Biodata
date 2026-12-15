"use client";

import React, { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Database, X, Copy, Check } from "lucide-react";
import type { PlayerPageData } from "@/types/player";

// Side drawer showing the raw player JSON with a copy button.
// Radix Dialog gives it Esc-to-close, focus kept inside, and focus returned on close.
export function RawDataDrawer({ data, onClose }: { data: PlayerPageData; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  const copyPayload = () => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 w-full max-w-xl h-full bg-[#070b14] border-l border-white/[0.1] p-6 flex flex-col shadow-2xl focus:outline-none"
        >
          <div className="flex items-center justify-start gap-8 lg:gap-10 pb-4 border-b border-white/[0.08]">
            <Dialog.Title className="flex items-center gap-2 text-cyan-400 font-mono font-bold text-sm">
              <Database className="w-4 h-4" />
              <span>RAW VALVE TELEMETRY PAYLOAD</span>
            </Dialog.Title>
            <button
              onClick={onClose}
              aria-label="Close raw data drawer"
              className="p-1 rounded-lg hover:bg-white/[0.06] text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-auto my-4 p-4 rounded-xl bg-black/50 border border-white/[0.06] font-mono text-xs text-gray-300">
            <pre>{JSON.stringify(data, null, 2)}</pre>
          </div>
          <button
            onClick={copyPayload}
            className="w-full py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-mono text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? "Copied Payload!" : "Copy JSON Payload"}</span>
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
