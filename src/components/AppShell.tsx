"use client";

import { AppHeader } from "@/components/AppHeader";
import { PortfolioProvider } from "@/context/portfolio-context";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <PortfolioProvider>
      <AppHeader />
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </div>
    </PortfolioProvider>
  );
}
