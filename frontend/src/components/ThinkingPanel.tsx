import { useEffect, useState } from "react";

import type { ThinkingStep } from "@/types/chat";

type ThinkingPanelProps = {
  steps: ThinkingStep[];
  isStreaming?: boolean;
};

function formatStatus(status: ThinkingStep["status"]) {
  if (status === "completed") return "Done";
  if (status === "failed") return "Failed";
  if (status === "skipped") return "Skipped";
  return "Live";
}

function statusTone(status: ThinkingStep["status"]) {
  if (status === "completed") return "text-brand-moss bg-brand-moss/10 border-brand-moss/15";
  if (status === "failed") return "text-red-700 bg-red-500/10 border-red-500/15";
  if (status === "skipped") return "text-brand-charcoal/60 bg-brand-charcoal/5 border-brand-charcoal/10";
  return "text-brand-clay bg-brand-clay/10 border-brand-clay/15";
}

export function ThinkingPanel({ steps, isStreaming = false }: ThinkingPanelProps) {
  const [open, setOpen] = useState(isStreaming);

  useEffect(() => {
    if (isStreaming) {
      setOpen(true);
    }
  }, [isStreaming]);

  if (!steps.length) {
    return null;
  }

  return (
    <section className="w-full">
      <button
        type="button"
        className="w-full flex items-center justify-between gap-3 rounded-xl border border-brand-charcoal/10 bg-brand-cream/40 px-3 py-2 text-left transition-colors hover:bg-brand-cream"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <div className="flex items-center gap-2">
          <span className="font-ibm-plex text-[10px] uppercase tracking-widest text-brand-charcoal/50">Thinking</span>
          {isStreaming ? (
            <span className="font-ibm-plex text-[10px] uppercase tracking-widest text-brand-clay">Live</span>
          ) : (
            <span className="font-ibm-plex text-[10px] uppercase tracking-widest text-brand-charcoal/40">
              {steps.length} step{steps.length === 1 ? "" : "s"}
            </span>
          )}
        </div>
        <span className="text-brand-charcoal/40 text-xs">{open ? "▴" : "▾"}</span>
      </button>
      {open ? (
        <div className="mt-3 space-y-2">
          {steps.map((step) => (
            <article
              key={step.step_id}
              className="rounded-xl border border-brand-charcoal/10 bg-white/70 px-3 py-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-outfit text-sm font-medium text-brand-charcoal truncate">{step.label}</div>
                  <div className="font-outfit text-xs text-brand-charcoal/60 mt-0.5">{step.detail}</div>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 font-ibm-plex text-[10px] uppercase tracking-widest ${statusTone(step.status)}`}
                >
                  {formatStatus(step.status)}
                </span>
              </div>
              {step.provider || step.model ? (
                <div className="mt-1 font-ibm-plex text-[10px] uppercase tracking-widest text-brand-charcoal/40">
                  {[step.provider, step.model].filter(Boolean).join(" / ")}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
