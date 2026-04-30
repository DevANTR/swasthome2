"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { callDeleteUserAccount } from "@/lib/functions";

interface Props {
  open: boolean;
  onClose: () => void;
  onDeleted: () => void;
  familyName: string;
  familyUid: string;
}

export function DeleteFamilyConfirmModal({
  open,
  onClose,
  onDeleted,
  familyName,
  familyUid,
}: Props) {
  const [stage, setStage] = useState<1 | 2>(1);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setStage(1);
    setTyped("");
    setError(null);
    onClose();
  };

  const proceed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (typed.trim() !== familyName.trim()) {
      setError("The name does not match.");
      return;
    }
    setBusy(true);
    try {
      await callDeleteUserAccount({ uid: familyUid });
      onDeleted();
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title="Delete family account" size="md">
      {stage === 1 ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm">
            This will permanently delete the <strong>{familyName}</strong> account
            and ALL data including all members and medical records. This cannot
            be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => setStage(2)}>
              Continue
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={proceed} className="flex flex-col gap-4">
          <Field
            label={`Type "${familyName}" to confirm`}
            error={error ?? undefined}
          >
            <Input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoFocus
              required
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={busy}>
              {busy ? "Deleting…" : "Permanently delete"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
