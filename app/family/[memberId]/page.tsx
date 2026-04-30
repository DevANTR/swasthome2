"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  getFamilyMember,
  listConsultationsForMember,
} from "@/lib/firestore";
import { ageFromDob, formatDate } from "@/lib/dates";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PinGate } from "@/components/family/PinGate";
import { ChangePinModal } from "@/components/family/ChangePinModal";
import type { Consultation, FamilyMember } from "@/types";

export default function FamilyMemberPage() {
  const params = useParams<{ memberId: string }>();
  const memberId = params.memberId;
  const [member, setMember] = useState<FamilyMember | null>(null);
  const [history, setHistory] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [changePinOpen, setChangePinOpen] = useState(false);

  const reload = useCallback(async () => {
    const [m, h] = await Promise.all([
      getFamilyMember(memberId),
      listConsultationsForMember(memberId),
    ]);
    setMember(m);
    setHistory(h);
    setLoading(false);
  }, [memberId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (loading) return <div className="text-sm text-ink-faint">Loading…</div>;
  if (!member)
    return <div className="text-sm text-bad-text">Record not found.</div>;

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-4xl">
        <Link href="/family" className="text-xs text-ink-faint hover:text-ink">
          ← All members
        </Link>
        <div className="mt-10">
          <PinGate member={member} onUnlocked={() => setUnlocked(true)} />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/family" className="text-xs text-ink-faint hover:text-ink">
        ← All members
      </Link>
      <header className="mt-3 mb-8 flex items-end justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-ink-faint">
            Medical records
          </div>
          <h1 className="mt-1 text-3xl font-medium tracking-tight">
            {member.name}
          </h1>
          <p className="mt-1 text-sm text-ink-faint">
            {ageFromDob(member.dob)} years · <span className="capitalize">{member.gender}</span>
          </p>
        </div>
        <Button variant="secondary" onClick={() => setChangePinOpen(true)}>
          Change PIN
        </Button>
      </header>

      {!member.pinChanged && (
        <div className="mb-6 rounded border border-warn-text/30 bg-warn p-3 text-sm text-warn-text">
          Your PIN is the default 1234. We recommend changing it.
        </div>
      )}

      <h2 className="mb-3 text-sm uppercase tracking-wide text-ink-faint">
        Consultations
      </h2>
      {history.length === 0 ? (
        <div className="rounded-lg border border-line bg-canvas-raised p-6 text-sm text-ink-faint">
          No consultations yet.
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {history.map((c) => (
            <li
              key={c.id}
              className="rounded-lg border border-line bg-canvas-raised p-5"
            >
              <div className="mb-2 flex items-center justify-between">
                <div className="text-sm">{formatDate(c.date)}</div>
                <Badge tone={c.type === "first" ? "accent" : "neutral"}>
                  {c.type === "first" ? "First Visit" : "Follow-up"}
                </Badge>
              </div>
              {c.chiefComplaint && (
                <p className="mb-3 text-sm text-ink-dim">
                  <strong className="text-ink">Reported:</strong> {c.chiefComplaint}
                </p>
              )}
              <div className="rounded border border-line bg-canvas-sunken p-4">
                <div className="mb-2 text-xs uppercase tracking-wide text-ink-faint">
                  Prescription
                </div>
                <div className="text-sm">
                  <strong>{c.prescription.remedy}</strong> {c.prescription.potency}
                </div>
                <div className="mt-1 text-xs text-ink-dim">
                  {c.prescription.repetition}
                </div>
                {c.prescription.notes && (
                  <div className="mt-3 text-xs text-ink-dim">
                    {c.prescription.notes}
                  </div>
                )}
                {c.prescription.nextFollowUp && (
                  <div className="mt-3 text-xs text-ink-faint">
                    Next visit: {c.prescription.nextFollowUp}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ChangePinModal
        open={changePinOpen}
        member={member}
        onClose={() => setChangePinOpen(false)}
        onChanged={reload}
      />
    </div>
  );
}
