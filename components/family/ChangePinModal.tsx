"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { isValidPinFormat, sha256Hex } from "@/lib/hash";
import { updateMemberPin } from "@/lib/firestore";
import type { FamilyMember } from "@/types";

interface Props {
  open: boolean;
  member: FamilyMember;
  onClose: () => void;
  onChanged: () => void;
}

export function ChangePinModal({ open, member, onClose, onChanged }: Props) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setCurrent("");
    setNext("");
    setConfirm("");
    setError(null);
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (![current, next, confirm].every(isValidPinFormat)) {
      setError("PINs must be 4 digits.");
      return;
    }
    if (next !== confirm) {
      setError("New PINs do not match.");
      return;
    }
    setBusy(true);
    try {
      const currentHash = await sha256Hex(current);
      if (currentHash !== member.pin) {
        setError("Current PIN is incorrect.");
        return;
      }
      const newHash = await sha256Hex(next);
      await updateMemberPin(member.id, newHash);
      onChanged();
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change PIN.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title="Change PIN" size="sm">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Current PIN">
          <Input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={current}
            onChange={(e) => setCurrent(e.target.value.replace(/[^0-9]/g, ""))}
            required
            autoFocus
          />
        </Field>
        <Field label="New PIN">
          <Input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={next}
            onChange={(e) => setNext(e.target.value.replace(/[^0-9]/g, ""))}
            required
          />
        </Field>
        <Field label="Confirm new PIN" error={error ?? undefined}>
          <Input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value.replace(/[^0-9]/g, ""))}
            required
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save PIN"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
