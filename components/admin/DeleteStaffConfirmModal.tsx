"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { callDeleteUserAccount } from "@/lib/functions";

interface Props {
  open: boolean;
  onClose: () => void;
  onDeleted: () => void;
  account: { id: string; name: string; email: string };
}

export function DeleteStaffConfirmModal({ open, onClose, onDeleted, account }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const proceed = async () => {
    setBusy(true);
    setError(null);
    try {
      await callDeleteUserAccount({ uid: account.id });
      onDeleted();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Delete staff account" size="md">
      <div className="flex flex-col gap-4">
        <p className="text-sm">
          Deleting <strong>{account.name}</strong> will remove their account
          permanently. Consultations they recorded will remain.
        </p>
        {error && <div className="text-sm text-bad-text">{error}</div>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={proceed} disabled={busy}>
            {busy ? "Deleting…" : "Delete account"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
