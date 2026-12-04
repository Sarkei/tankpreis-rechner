import React, { useState } from "react";
import { Copy, Check } from "lucide-react";
import { copyToClipboard, formatIbanDisplay, normalizeIban } from "../lib/iban.ts";
import { clsx } from "clsx";

export default function CopyIbanButton({
  iban,
  className,
  size = "md",
}: {
  iban: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const [copied, setCopied] = useState(false);
  const display = formatIbanDisplay(iban);
  const raw = normalizeIban(iban);

  if (!raw) return null;

  async function handleCopy() {
    const ok = await copyToClipboard(raw);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={clsx(
        "flex items-center gap-2 w-full rounded-xl border border-line-strong bg-surface-2/80",
        "hover:border-accent/50 hover:bg-surface-2 active:scale-[0.98] transition-all text-left",
        size === "sm" ? "px-3 py-2" : "px-4 py-3",
        className
      )}
    >
      <div className="flex-1 min-w-0">
        <p className="text-[10px] uppercase tracking-wide text-muted font-medium">IBAN</p>
        <p className={clsx("font-mono text-ink truncate", size === "sm" ? "text-xs" : "text-sm")}>
          {display}
        </p>
      </div>
      <div className={clsx(
        "shrink-0 flex items-center justify-center rounded-lg",
        copied ? "bg-success/20 text-success" : "bg-accent/20 text-accent",
        size === "sm" ? "w-8 h-8" : "w-10 h-10"
      )}>
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      </div>
    </button>
  );
}
