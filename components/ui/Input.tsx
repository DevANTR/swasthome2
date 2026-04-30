"use client";

import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function Field({ label, hint, error, children }: FieldProps) {
  return (
    <label className="block">
      <div className="mb-2 text-sm text-ink-dim">{label}</div>
      {children}
      {hint && !error && (
        <div className="mt-1 text-xs text-ink-faint">{hint}</div>
      )}
      {error && <div className="mt-1 text-xs text-bad-text">{error}</div>}
    </label>
  );
}

const baseField =
  "block w-full rounded bg-canvas-raised border border-line px-3 py-2.5 text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={[baseField, props.className ?? ""].join(" ")} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={[baseField, "min-h-[88px] resize-y", props.className ?? ""].join(" ")}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={[baseField, props.className ?? ""].join(" ")} />;
}
