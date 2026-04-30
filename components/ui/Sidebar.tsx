"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { signOut } from "@/lib/auth";

export interface NavItem {
  href: string;
  label: string;
  icon?: ReactNode;
}

interface Props {
  items: NavItem[];
  title: string;
  subtitle?: string;
}

export function Sidebar({ items, title, subtitle }: Props) {
  const pathname = usePathname();
  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-line bg-canvas-sunken px-4 py-6">
      <div className="mb-8">
        <div className="text-lg font-medium tracking-wide">{title}</div>
        {subtitle && (
          <div className="mt-1 text-xs text-ink-faint">{subtitle}</div>
        )}
      </div>
      <nav className="flex flex-col gap-1">
        {items.map((it) => {
          const active = pathname === it.href || pathname.startsWith(it.href + "/");
          return (
            <Link
              key={it.href}
              href={it.href}
              className={[
                "rounded px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-canvas-raised text-ink"
                  : "text-ink-dim hover:bg-canvas-raised hover:text-ink",
              ].join(" ")}
            >
              {it.label}
            </Link>
          );
        })}
      </nav>
      <button
        onClick={() => signOut()}
        className="mt-auto rounded px-3 py-2 text-left text-xs text-ink-faint hover:bg-canvas-raised hover:text-ink"
      >
        Sign out
      </button>
    </aside>
  );
}
