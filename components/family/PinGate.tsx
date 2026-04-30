"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { isValidPinFormat, sha256Hex } from "@/lib/hash";
import type { FamilyMember } from "@/types";

const COOLDOWN_SECONDS = 30;
const ATTEMPTS_BEFORE_COOLDOWN = 5;

interface Props {
  member: FamilyMember;
  onUnlocked: () => void;
}

export function PinGate({ member, onUnlocked }: Props) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const t = setInterval(() => setCooldownLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [cooldownLeft]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldownLeft > 0) return;
    if (!isValidPinFormat(pin)) {
      setError("PIN must be 4 digits.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const hash = await sha256Hex(pin);
      if (hash === member.pin) {
        onUnlocked();
        return;
      }
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      if (newAttempts >= ATTEMPTS_BEFORE_COOLDOWN) {
        setCooldownLeft(COOLDOWN_SECONDS);
        setAttempts(0);
        setError(`Too many attempts. Try again in ${COOLDOWN_SECONDS}s.`);
      } else {
        setError("Incorrect PIN.");
      }
      setPin("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm rounded-lg border border-line bg-canvas-raised p-8">
      <h2 className="text-xl font-medium">{member.name}</h2>
      <p className="mt-1 mb-6 text-xs text-ink-faint">
        Enter your 4-digit PIN to view medical records.
      </p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="PIN" error={error ?? undefined}>
          <Input
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4}"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ""))}
            disabled={cooldownLeft > 0 || busy}
            autoFocus
            required
          />
        </Field>
        <Button type="submit" disabled={busy || cooldownLeft > 0}>
          {cooldownLeft > 0 ? `Wait ${cooldownLeft}s` : busy ? "Checking…" : "Unlock"}
        </Button>
        {!member.pinChanged && cooldownLeft === 0 && (
          <p className="text-xs text-warn-text">
            Default PIN is 1234. Please change it after unlocking.
          </p>
        )}
      </form>
    </div>
  );
}
