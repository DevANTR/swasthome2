"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  listAllFamilyAccounts,
  listAllStaff,
  listAllSubscriptions,
  listRecentAuditLogs,
} from "@/lib/firestore";
import { deriveStatus, isExpiringWithin } from "@/lib/subscription";
import { formatDate, formatDateTime } from "@/lib/dates";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ROLES } from "@/types/roles";
import type { Account, AuditLog, Subscription } from "@/types";

export default function AdminOverviewPage() {
  const [families, setFamilies] = useState<Account[]>([]);
  const [staff, setStaff] = useState<Account[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [f, s, sub, log] = await Promise.all([
          listAllFamilyAccounts(),
          listAllStaff(),
          listAllSubscriptions(),
          listRecentAuditLogs(10),
        ]);
        setFamilies(f);
        setStaff(s);
        setSubs(sub);
        setLogs(log);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load.");
      }
    })();
  }, []);

  const now = new Date();
  const active = subs.filter(
    (s) => deriveStatus(s.subscriptionEnd.toDate(), now) === "active",
  ).length;
  const expired = subs.length - active;

  const expiringSoon = subs.filter((s) =>
    isExpiringWithin(s.subscriptionEnd.toDate(), 30, now),
  );

  const staffByRole = (token: string) =>
    staff.filter((a) => a.role === token).length;

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-10 flex items-end justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-ink-faint">
            Admin
          </div>
          <h1 className="mt-1 text-3xl font-medium tracking-tight">Overview</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/families">
            <Button variant="secondary">+ New Family</Button>
          </Link>
          <Link href="/admin/staff">
            <Button>+ New Staff</Button>
          </Link>
        </div>
      </header>

      {error && (
        <div className="mb-6 rounded border border-bad-text/30 bg-bad p-3 text-sm text-bad-text">
          {error}
        </div>
      )}

      <section className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card label="Family accounts" value={families.length}>
          <span className="text-ok-text">{active} active</span>
          <span className="mx-2 text-ink-faint">·</span>
          <span className="text-bad-text">{expired} expired</span>
        </Card>
        <Card label="Staff" value={staff.length}>
          <span className="text-ink-dim">
            {staffByRole(ROLES.doctor)} doctors · {staffByRole(ROLES.labTech)} lab ·{" "}
            {staffByRole(ROLES.receptionist)} reception · {staffByRole(ROLES.admin)} admins
          </span>
        </Card>
        <Card label="Expiring within 30 days" value={expiringSoon.length}>
          <span className="text-warn-text">Action recommended</span>
        </Card>
      </section>

      <section className="mb-10">
        <h2 className="mb-3 text-sm uppercase tracking-wide text-ink-faint">
          Subscriptions expiring soon
        </h2>
        {expiringSoon.length === 0 ? (
          <div className="rounded-lg border border-line bg-canvas-raised p-6 text-sm text-ink-faint">
            Nothing expiring in the next 30 days.
          </div>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-canvas-raised">
            {expiringSoon.map((s) => {
              const fam = families.find((f) => f.id === s.familyId);
              return (
                <li key={s.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <div className="text-sm">{fam?.name ?? s.familyId}</div>
                    <div className="text-xs text-ink-faint">
                      Expires {formatDate(s.subscriptionEnd)}
                    </div>
                  </div>
                  <Link href="/admin/families">
                    <Button size="sm" variant="secondary">
                      Extend
                    </Button>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm uppercase tracking-wide text-ink-faint">
          Recent activity
        </h2>
        {logs.length === 0 ? (
          <div className="rounded-lg border border-line bg-canvas-raised p-6 text-sm text-ink-faint">
            No activity recorded yet.
          </div>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-canvas-raised">
            {logs.map((l) => (
              <li key={l.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <div className="text-sm">{l.action}</div>
                  <div className="text-xs text-ink-faint">
                    by {l.performedBy.name} · {formatDateTime(l.timestamp)}
                  </div>
                </div>
                <Badge tone="neutral">{l.targetType}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Card({ label, value, children }: { label: string; value: number; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-canvas-raised p-6">
      <div className="text-xs uppercase tracking-wide text-ink-faint">{label}</div>
      <div className="my-2 text-3xl font-medium">{value}</div>
      <div className="text-xs">{children}</div>
    </div>
  );
}
