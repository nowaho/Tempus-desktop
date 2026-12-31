import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "./button";

export function Code({ children, label }: { children: string; label: string }) {
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(""), 2000);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(children);
      setFeedback("Copied");
    } catch {
      setFeedback("Copy failed");
    }
  }

  const Icon = feedback === "Copied" ? Check : Copy;
  return (
    <figure data-slot="code" className="min-w-0 overflow-hidden rounded-xl border border-input bg-muted/40">
      <figcaption className="flex items-center justify-between border-b border-input px-4 py-2 text-xs">
        {label}
        <Button variant="ghost" className="px-3 text-xs" onClick={copy}>
          <Icon aria-hidden className="size-4" />
          <span aria-live="polite">{feedback || "Copy"}</span>
        </Button>
      </figcaption>
      <pre tabIndex={0} aria-label={label} className="max-h-80 overflow-auto p-4 font-mono text-xs leading-5">
        <code>{children}</code>
      </pre>
    </figure>
  );
}
