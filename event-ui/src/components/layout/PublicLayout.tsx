"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { AppHeader, navLinks } from "@/components/header/AppHeader";

type PublicLayoutProps = {
  children: ReactNode;
};

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />
      <main className="flex-1">{children}</main>
      <footer className="mt-16 border-t bg-surface-low">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-center sm:flex-row sm:text-left lg:px-8">
          <p className="font-display text-base font-semibold text-foreground">
            Sri Lankan Association in Tampere
          </p>
          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {link.label}
              </Link>
            ))}
            <span className="font-mono text-xs text-muted-foreground">
              © 2026 · All rights reserved
            </span>
          </nav>
        </div>
      </footer>
    </div>
  );
}
