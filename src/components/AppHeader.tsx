"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { FxRatesStrip } from "@/components/FxRatesStrip";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "대시보드" },
  { href: "/assets", label: "자산" },
] as const;

export function AppHeader({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md",
        className,
      )}
    >
      <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="font-heading text-sm font-semibold tracking-tight text-foreground"
        >
          포트폴리오
        </Link>
        <FxRatesStrip className="order-3 w-full justify-center sm:order-none sm:w-auto sm:flex-1 sm:justify-center" />
        <nav className="flex shrink-0 items-center gap-1 text-sm">
          {links.map(({ href, label }) => {
            const active =
              href === "/"
                ? pathname === "/"
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "rounded-lg px-3 py-1.5 transition-colors",
                  active
                    ? "bg-muted font-medium text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
