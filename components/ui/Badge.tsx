import type { ReactNode } from "react";

type Tone = "neutral" | "ok" | "warn" | "bad" | "accent";

const TONE: Record<Tone, string> = {
  neutral: "bg-canvas-sunken text-ink-dim border-line",
  ok: "bg-ok text-ok-text border-ok-text/20",
  warn: "bg-warn text-warn-text border-warn-text/20",
  bad: "bg-bad text-bad-text border-bad-text/20",
  accent: "bg-accent-soft text-accent border-accent/30",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={[
        "inline-flex items-center rounded px-2 py-0.5 text-xs font-medium border",
        TONE[tone],
      ].join(" ")}
    >
      {children}
    </span>
  );
}

export function StatusChip({ status }: { status: "active" | "expired" | "inactive" | "pending" }) {
  const map: Record<typeof status, { tone: Tone; label: string }> = {
    active: { tone: "ok", label: "Active" },
    expired: { tone: "bad", label: "Expired" },
    inactive: { tone: "neutral", label: "Inactive" },
    pending: { tone: "warn", label: "Pending" },
  };
  const { tone, label } = map[status];
  return <Badge tone={tone}>{label}</Badge>;
}
