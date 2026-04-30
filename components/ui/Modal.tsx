"use client";

import { useEffect, type ReactNode } from "react";

interface Props {
  open: boolean;
  onClose?: () => void;
  /** When true, the backdrop click and Escape key cannot dismiss the modal. */
  blocking?: boolean;
  title?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}

const SIZES = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export function Modal({ open, onClose, blocking, title, children, size = "md" }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !blocking) onClose?.();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, blocking, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={() => !blocking && onClose?.()}
      aria-modal
      role="dialog"
    >
      <div
        className={[
          "w-full",
          SIZES[size],
          "rounded-lg bg-canvas-raised border border-line shadow-2xl",
        ].join(" ")}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="border-b border-line px-6 py-4 text-base font-medium">
            {title}
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
