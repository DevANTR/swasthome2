"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Input";
import { Table, TBody, THead, Tr, Th, Td, EmptyRow } from "@/components/ui/Table";
import { StatusChip } from "@/components/ui/Badge";
import { callExtendSubscription } from "@/lib/functions";
import { ALLOWED_MONTHS, type AllowedMonths, type Subscription } from "@/types";
import { deriveStatus } from "@/lib/subscription";
import { formatDate } from "@/lib/dates";

interface Props {
  subscription: Subscription;
  onExtended: () => void;
}

export function ExtendSubscriptionPanel({ subscription, onExtended }: Props) {
  const [months, setMonths] = useState<AllowedMonths>(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const status = deriveStatus(subscription.subscriptionEnd.toDate());

  const extend = async () => {
    setBusy(true);
    setError(null);
    try {
      await callExtendSubscription({ familyId: subscription.familyId, months });
      onExtended();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Extension failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Status">
          <StatusChip status={status} />
        </Stat>
        <Stat label="Start">{formatDate(subscription.subscriptionStart)}</Stat>
        <Stat label="Expires">{formatDate(subscription.subscriptionEnd)}</Stat>
      </div>

      <div className="rounded-lg border border-line bg-canvas-sunken p-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Extend by">
            <Select
              value={months}
              onChange={(e) => setMonths(Number(e.target.value) as AllowedMonths)}
            >
              {ALLOWED_MONTHS.map((m) => (
                <option key={m} value={m}>
                  +{m} months
                </option>
              ))}
            </Select>
          </Field>
          <Button onClick={extend} disabled={busy}>
            {busy ? "Extending…" : "Apply extension"}
          </Button>
        </div>
        {error && <div className="mt-2 text-sm text-bad-text">{error}</div>}
        <p className="mt-3 text-xs text-ink-faint">
          Extension is added to the current expiry date — unused time is preserved.
        </p>
      </div>

      <div>
        <h3 className="mb-2 text-sm uppercase tracking-wide text-ink-faint">
          Extension history
        </h3>
        <Table>
          <THead>
            <Tr>
              <Th>Date added</Th>
              <Th>Months</Th>
              <Th>Added by</Th>
              <Th>New expiry</Th>
            </Tr>
          </THead>
          <TBody>
            {subscription.history.length === 0 ? (
              <EmptyRow colSpan={4}>No extensions yet.</EmptyRow>
            ) : (
              subscription.history.map((h, i) => (
                <Tr key={i}>
                  <Td>{formatDate(h.addedAt)}</Td>
                  <Td>+{h.addedMonths}</Td>
                  <Td className="font-mono text-xs">{h.addedBy.slice(0, 8)}…</Td>
                  <Td>{formatDate(h.newEndDate)}</Td>
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      </div>
    </div>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded border border-line bg-canvas-sunken p-3">
      <div className="text-xs uppercase tracking-wide text-ink-faint">{label}</div>
      <div className="mt-1 text-sm">{children}</div>
    </div>
  );
}
