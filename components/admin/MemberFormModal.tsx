"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Input";
import { callManageFamilyMember } from "@/lib/functions";
import type { FamilyMember, Gender, Relation } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  familyId: string;
  /** Pass an existing member to edit; omit to create. */
  member?: FamilyMember | null;
}

export function MemberFormModal({ open, onClose, onSaved, familyId, member }: Props) {
  const editing = !!member;
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<Gender>("male");
  const [relation, setRelation] = useState<Relation>("self");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(member?.name ?? "");
    setDob(member?.dob ?? "");
    setGender(member?.gender ?? "male");
    setRelation(member?.relation ?? "self");
    setError(null);
  }, [open, member]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (editing && member) {
        await callManageFamilyMember({
          action: {
            kind: "update",
            memberId: member.id,
            name: name.trim(),
            dob,
            gender,
            relation,
          },
        });
      } else {
        await callManageFamilyMember({
          action: {
            kind: "create",
            familyId,
            name: name.trim(),
            dob,
            gender,
            relation,
          },
        });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Edit member" : "Add member"}
      size="md"
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Name">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
        </Field>
        <Field label="Date of birth">
          <Input
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            required
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Gender">
            <Select value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </Select>
          </Field>
          <Field label="Relation">
            <Select
              value={relation}
              onChange={(e) => setRelation(e.target.value as Relation)}
            >
              <option value="self">Self</option>
              <option value="spouse">Spouse</option>
              <option value="child">Child</option>
              <option value="parent">Parent</option>
              <option value="other">Other</option>
            </Select>
          </Field>
        </div>
        {error && <div className="text-sm text-bad-text">{error}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : editing ? "Save" : "Add"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
