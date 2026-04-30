"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";
import { createConsultation } from "@/lib/firestore";
import type {
  ConsultationType,
  ImprovementStatus,
  NewConsultationInput,
  Prescription,
} from "@/types";

interface Props {
  doctorId: string;
  familyId: string;
  memberId: string;
  onSubmitted: () => void;
  onCancel: () => void;
}

interface FormState {
  type: ConsultationType | "";
  chiefComplaint: string;
  duration: string;
  modalities: string;
  concomitants: string;
  changes: string;
  newSymptoms: string;
  improvementStatus: ImprovementStatus | "";
  prescription: Prescription;
}

const EMPTY_FORM: FormState = {
  type: "",
  chiefComplaint: "",
  duration: "",
  modalities: "",
  concomitants: "",
  changes: "",
  newSymptoms: "",
  improvementStatus: "",
  prescription: {
    remedy: "",
    potency: "",
    repetition: "",
    notes: "",
    nextFollowUp: "",
  },
};

export function ConsultationForm({
  doctorId,
  familyId,
  memberId,
  onSubmitted,
  onCancel,
}: Props) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // STRICT: cannot proceed unless current step is fully valid.
  const step1Valid = form.type === "first" || form.type === "followup";

  const step2Valid =
    form.type === "first"
      ? !!(
          form.chiefComplaint.trim() &&
          form.duration.trim() &&
          form.modalities.trim() &&
          form.concomitants.trim()
        )
      : !!(form.changes.trim() && form.improvementStatus);

  const step3Valid = !!(
    form.prescription.remedy.trim() &&
    form.prescription.potency.trim() &&
    form.prescription.repetition.trim() &&
    form.prescription.notes.trim() &&
    form.prescription.nextFollowUp
  );

  const next = () => {
    if (step === 1 && !step1Valid) return;
    if (step === 2 && !step2Valid) return;
    if (step === 3 && !step3Valid) return;
    setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
  };

  const back = () => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s));

  const submit = async () => {
    if (!step1Valid || !step2Valid || !step3Valid) return;
    setBusy(true);
    setError(null);
    try {
      const base: NewConsultationInput = {
        memberId,
        familyId,
        doctorId,
        date: new Date(),
        type: form.type as ConsultationType,
        chiefComplaint: form.type === "first" ? form.chiefComplaint : "",
        duration: form.type === "first" ? form.duration : "",
        modalities: form.type === "first" ? form.modalities : "",
        concomitants: form.type === "first" ? form.concomitants : "",
        prescription: form.prescription,
      };
      if (form.type === "followup") {
        base.changes = form.changes;
        base.newSymptoms = form.newSymptoms || undefined;
        base.improvementStatus = form.improvementStatus as ImprovementStatus;
      }
      await createConsultation(base);
      onSubmitted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save consultation.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-line bg-canvas-raised p-6">
      <div className="mb-6 flex items-center gap-1 text-xs uppercase tracking-wide text-ink-faint">
        <StepDot active={step >= 1} done={step > 1}>
          1 Type
        </StepDot>
        <Sep />
        <StepDot active={step >= 2} done={step > 2}>
          2 Complaints
        </StepDot>
        <Sep />
        <StepDot active={step >= 3} done={step > 3}>
          3 Prescription
        </StepDot>
        <Sep />
        <StepDot active={step >= 4} done={false}>
          4 Review
        </StepDot>
      </div>

      {step === 1 && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-ink-dim">
            Select the type of consultation. All fields in subsequent steps are
            required — there is no draft state.
          </p>
          <div className="flex gap-3">
            <ChoiceButton
              selected={form.type === "first"}
              onClick={() => setForm({ ...form, type: "first" })}
            >
              First Visit
            </ChoiceButton>
            <ChoiceButton
              selected={form.type === "followup"}
              onClick={() => setForm({ ...form, type: "followup" })}
            >
              Follow-Up
            </ChoiceButton>
          </div>
        </div>
      )}

      {step === 2 && form.type === "first" && (
        <div className="flex flex-col gap-4">
          <Field label="Chief complaint">
            <Textarea
              value={form.chiefComplaint}
              onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })}
              required
            />
          </Field>
          <Field label="Duration">
            <Input
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
              placeholder="e.g. 3 weeks"
              required
            />
          </Field>
          <Field
            label="Modalities"
            hint="What makes it better or worse?"
          >
            <Textarea
              value={form.modalities}
              onChange={(e) => setForm({ ...form, modalities: e.target.value })}
              required
            />
          </Field>
          <Field label="Concomitant symptoms">
            <Textarea
              value={form.concomitants}
              onChange={(e) => setForm({ ...form, concomitants: e.target.value })}
              required
            />
          </Field>
        </div>
      )}

      {step === 2 && form.type === "followup" && (
        <div className="flex flex-col gap-4">
          <Field label="Changes since last visit">
            <Textarea
              value={form.changes}
              onChange={(e) => setForm({ ...form, changes: e.target.value })}
              required
            />
          </Field>
          <Field label="New symptoms (optional)">
            <Textarea
              value={form.newSymptoms}
              onChange={(e) => setForm({ ...form, newSymptoms: e.target.value })}
            />
          </Field>
          <Field label="Improvement status">
            <Select
              value={form.improvementStatus}
              onChange={(e) =>
                setForm({
                  ...form,
                  improvementStatus: e.target.value as ImprovementStatus,
                })
              }
              required
            >
              <option value="">— Select —</option>
              <option value="worse">Worse</option>
              <option value="same">Same</option>
              <option value="slightly_better">Slightly Better</option>
              <option value="much_better">Much Better</option>
              <option value="cured">Cured</option>
            </Select>
          </Field>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Remedy">
              <Input
                value={form.prescription.remedy}
                onChange={(e) =>
                  setForm({
                    ...form,
                    prescription: { ...form.prescription, remedy: e.target.value },
                  })
                }
                required
              />
            </Field>
            <Field label="Potency">
              <Input
                value={form.prescription.potency}
                onChange={(e) =>
                  setForm({
                    ...form,
                    prescription: { ...form.prescription, potency: e.target.value },
                  })
                }
                required
              />
            </Field>
          </div>
          <Field label="Repetition / dosage schedule">
            <Input
              value={form.prescription.repetition}
              onChange={(e) =>
                setForm({
                  ...form,
                  prescription: { ...form.prescription, repetition: e.target.value },
                })
              }
              required
            />
          </Field>
          <Field label="Doctor's notes">
            <Textarea
              value={form.prescription.notes}
              onChange={(e) =>
                setForm({
                  ...form,
                  prescription: { ...form.prescription, notes: e.target.value },
                })
              }
              required
            />
          </Field>
          <Field label="Next follow-up date">
            <Input
              type="date"
              value={form.prescription.nextFollowUp}
              onChange={(e) =>
                setForm({
                  ...form,
                  prescription: {
                    ...form.prescription,
                    nextFollowUp: e.target.value,
                  },
                })
              }
              required
            />
          </Field>
        </div>
      )}

      {step === 4 && (
        <div className="flex flex-col gap-4 text-sm">
          <SummaryRow label="Type">
            {form.type === "first" ? "First Visit" : "Follow-Up"}
          </SummaryRow>
          {form.type === "first" ? (
            <>
              <SummaryRow label="Chief complaint">{form.chiefComplaint}</SummaryRow>
              <SummaryRow label="Duration">{form.duration}</SummaryRow>
              <SummaryRow label="Modalities">{form.modalities}</SummaryRow>
              <SummaryRow label="Concomitants">{form.concomitants}</SummaryRow>
            </>
          ) : (
            <>
              <SummaryRow label="Changes">{form.changes}</SummaryRow>
              <SummaryRow label="New symptoms">{form.newSymptoms || "—"}</SummaryRow>
              <SummaryRow label="Improvement">{form.improvementStatus}</SummaryRow>
            </>
          )}
          <SummaryRow label="Remedy">
            {form.prescription.remedy} {form.prescription.potency}
          </SummaryRow>
          <SummaryRow label="Repetition">{form.prescription.repetition}</SummaryRow>
          <SummaryRow label="Notes">{form.prescription.notes}</SummaryRow>
          <SummaryRow label="Next follow-up">
            {form.prescription.nextFollowUp}
          </SummaryRow>
        </div>
      )}

      {error && (
        <div className="mt-4 rounded border border-bad-text/30 bg-bad p-3 text-sm text-bad-text">
          {error}
        </div>
      )}

      <div className="mt-6 flex justify-between gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <div className="flex gap-2">
          {step > 1 && (
            <Button variant="secondary" onClick={back} disabled={busy}>
              Back
            </Button>
          )}
          {step < 4 ? (
            <Button
              onClick={next}
              disabled={
                (step === 1 && !step1Valid) ||
                (step === 2 && !step2Valid) ||
                (step === 3 && !step3Valid)
              }
            >
              Next
            </Button>
          ) : (
            <Button onClick={submit} disabled={busy}>
              {busy ? "Submitting…" : "Submit consultation"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function StepDot({
  active,
  done,
  children,
}: {
  active: boolean;
  done: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      className={[
        "rounded px-2 py-1",
        done ? "text-accent" : active ? "text-ink" : "text-ink-faint",
      ].join(" ")}
    >
      {children}
    </span>
  );
}

function Sep() {
  return <span className="text-ink-faint">—</span>;
}

function ChoiceButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "flex-1 rounded-lg border px-6 py-8 text-base font-medium transition-colors",
        selected
          ? "border-accent bg-accent-soft text-accent"
          : "border-line bg-canvas-sunken text-ink hover:border-line-strong",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function SummaryRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[160px_1fr] gap-4 border-b border-line py-2 last:border-b-0">
      <div className="text-ink-faint">{label}</div>
      <div className="text-ink">{children}</div>
    </div>
  );
}
