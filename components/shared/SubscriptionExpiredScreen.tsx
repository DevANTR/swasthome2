"use client";

import { Button } from "@/components/ui/Button";
import { signOut } from "@/lib/auth";

export function SubscriptionExpiredScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="max-w-md text-center">
        <div className="mb-3 text-xs uppercase tracking-[0.2em] text-ink-faint">
          Swasthomeo
        </div>
        <h1 className="mb-4 text-2xl font-medium">Your subscription has expired.</h1>
        <p className="mb-6 text-ink-dim">
          Please contact the clinic to continue.
        </p>
        <Button variant="secondary" onClick={() => signOut()}>
          Sign out
        </Button>
      </div>
    </div>
  );
}
