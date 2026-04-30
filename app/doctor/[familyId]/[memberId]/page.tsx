"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Table, TBody, THead, Tr, Th, Td, EmptyRow } from "@/components/ui/Table";
import {
  getFamilyMember,
  listConsultationsForMember,
} from "@/lib/firestore";
import { ageFromDob, formatDate } from "@/lib/dates";
import { ConsultationForm } from "@/components/doctor/ConsultationForm";
import { useAuth } from "@/hooks/useAuth";
import type { Consultation, FamilyMember } from "@/types";

export default function DoctorMemberPage() {
  const params = useParams<{ familyId: string; memberId: string }>();
  const { familyId, memberId } = params;
  const auth = useAuth();
  const [member, setMember] = useState<FamilyMember | null>(null);
  const [history, setHistory] = useState<Consultation[]>([]);
  const [viewing, setViewing] = useState<Consultation | null>(null);
  const [composing, setComposing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [m, h] = await Promise.all([
      getFamilyMember(memberId),
      listConsultationsForMember(memberId),
    ]);
    setMember(m);
    setHistory(h);
    setLoading(false);
  }, [memberId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <div className="text-sm text-ink-faint">Loading…</div>;
  if (!member)
    return <div className="text-sm text-bad-text">Member not found.</div>;

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href={`/doctor/${familyId}`}
        className="text-xs text-ink-faint hover:text-ink"
      >
        ← Family members
      </Link>
      <header className="mt-3 mb-8 flex items-end justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-ink-faint">
            Member file
          </div>
          <h1 className="mt-1 text-3xl font-medium tracking-tight">
            {member.name}
          </h1>
          <p className="mt-1 text-sm text-ink-faint">
            {ageFromDob(member.dob)} years · <span className="capitalize">{member.gender}</span>{" "}
            · <span className="capitalize">{member.relation}</span>
          </p>
        </div>
        {!composing && (
          <Button onClick={() => setComposing(true)}>+ New consultation</Button>
        )}
      </header>

      {composing && auth.user && (
        <div className="mb-8">
          <ConsultationForm
            doctorId={auth.user.uid}
            familyId={familyId}
            memberId={memberId}
            onSubmitted={() => {
              setComposing(false);
              void load();
            }}
            onCancel={() => setComposing(false)}
          />
        </div>
      )}

      <h2 className="mb-3 text-sm uppercase tracking-wide text-ink-faint">
        Consultation history
      </h2>
      <Table>
        <THead>
          <Tr>
            <Th>Date</Th>
            <Th>Type</Th>
            <Th>Chief complaint</Th>
            <Th>Remedy</Th>
            <Th></Th>
          </Tr>
        </THead>
        <TBody>
          {history.length === 0 ? (
            <EmptyRow colSpan={5}>No consultations yet.</EmptyRow>
          ) : (
            history.map((c) => (
              <Tr key={c.id}>
                <Td>{formatDate(c.date)}</Td>
                <Td>
                  <Badge tone={c.type === "first" ? "accent" : "neutral"}>
                    {c.type === "first" ? "First" : "Follow-up"}
                  </Badge>
                </Td>
                <Td className="max-w-md truncate">
                  {c.chiefComplaint || c.changes || "—"}
                </Td>
                <Td>{c.prescription.remedy}</Td>
                <Td className="text-right">
                  <Button size="sm" variant="ghost" onClick={() => setViewing(c)}>
                    View
                  </Button>
                </Td>
              </Tr>
            ))
          )}
        </TBody>
      </Table>

      {viewing && (
        <Modal
          open
          onClose={() => setViewing(null)}
          title={`Consultation · ${formatDate(viewing.date)}`}
          size="lg"
        >
          <ConsultationDetail c={viewing} />
        </Modal>
      )}
    </div>
  );
}

function ConsultationDetail({ c }: { c: Consultation }) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <Row label="Type">{c.type === "first" ? "First Visit" : "Follow-Up"}</Row>
      {c.type === "first" ? (
        <>
          <Row label="Chief complaint">{c.chiefComplaint}</Row>
          <Row label="Duration">{c.duration}</Row>
          <Row label="Modalities">{c.modalities}</Row>
          <Row label="Concomitants">{c.concomitants}</Row>
        </>
      ) : (
        <>
          <Row label="Changes">{c.changes}</Row>
          <Row label="New symptoms">{c.newSymptoms || "—"}</Row>
          <Row label="Improvement">{c.improvementStatus}</Row>
        </>
      )}
      <Row label="Remedy">
        {c.prescription.remedy} {c.prescription.potency}
      </Row>
      <Row label="Repetition">{c.prescription.repetition}</Row>
      <Row label="Notes">{c.prescription.notes}</Row>
      <Row label="Next follow-up">{c.prescription.nextFollowUp}</Row>
      <p className="mt-2 text-xs text-ink-faint">
        Consultations are immutable after submission.
      </p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[160px_1fr] gap-4 border-b border-line py-2 last:border-b-0">
      <div className="text-ink-faint">{label}</div>
      <div className="text-ink">{children}</div>
    </div>
  );
}
