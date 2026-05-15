"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { computePortfolio } from "@/lib/calculations";
import type { FxKrwSnapshot } from "@/lib/portfolio-krw-fx";
import type { PortfolioBackup } from "@/lib/portfolio-backup";
import { createLocalStoragePortfolioSource } from "@/lib/storage";
import {
  appendValuationSnapshot,
  readValuationHistory,
  writeValuationHistory,
  type ValuationSnapshot,
} from "@/lib/valuation-history-storage";
import type { PortfolioAsset } from "@/types/portfolio";

type PortfolioContextValue = {
  ready: boolean;
  assets: PortfolioAsset[];
  /** 시세 새로고침 시 받은 FX 스냅샷(USD/EUR/JPY→KRW). 없으면 아직 갱신 전 */
  fxKrw: FxKrwSnapshot | null;
  setFxKrw: (fx: FxKrwSnapshot | null) => void;
  valuationHistory: ValuationSnapshot[];
  setValuationHistory: (history: ValuationSnapshot[]) => void;
  recordValuationSnapshot: (totalKrw: number, at?: string) => void;
  computation: ReturnType<typeof computePortfolio>;
  addAsset: (
    asset: Omit<PortfolioAsset, "id" | "createdAt" | "updatedAt">,
  ) => void;
  updateAsset: (id: string, patch: Partial<PortfolioAsset>) => void;
  deleteAsset: (id: string) => void;
  importPortfolioBackup: (backup: PortfolioBackup) => void;
};

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const repository = useMemo(() => createLocalStoragePortfolioSource(), []);
  const [assets, setAssets] = useState<PortfolioAsset[]>([]);
  const [fxKrw, setFxKrw] = useState<FxKrwSnapshot | null>(null);
  const [valuationHistory, setValuationHistory] = useState<ValuationSnapshot[]>(
    [],
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setAssets(repository.getAssets());
      setValuationHistory(readValuationHistory());
      setReady(true);
    });
  }, [repository]);

  const recordValuationSnapshot = useCallback(
    (totalKrw: number, at?: string) => {
      if (!Number.isFinite(totalKrw) || totalKrw < 0) return;
      const snapshot: ValuationSnapshot = {
        at: at ?? new Date().toISOString(),
        totalKrw,
      };
      const next = appendValuationSnapshot(snapshot);
      setValuationHistory(next);
    },
    [],
  );

  const commit = useCallback(
    (updater: (prev: PortfolioAsset[]) => PortfolioAsset[]) => {
      setAssets((prev) => {
        const next = updater(prev);
        repository.saveAssets(next);
        return next;
      });
    },
    [repository],
  );

  const addAsset = useCallback(
    (input: Omit<PortfolioAsset, "id" | "createdAt" | "updatedAt">) => {
      const now = new Date().toISOString();
      commit((prev) => [
        ...prev,
        {
          ...input,
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now,
        },
      ]);
    },
    [commit],
  );

  const updateAsset = useCallback(
    (id: string, patch: Partial<PortfolioAsset>) => {
      const now = new Date().toISOString();
      commit((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, ...patch, id: a.id, updatedAt: now } : a,
        ),
      );
    },
    [commit],
  );

  const deleteAsset = useCallback(
    (id: string) => {
      commit((prev) => prev.filter((a) => a.id !== id));
    },
    [commit],
  );

  const importPortfolioBackup = useCallback(
    (backup: PortfolioBackup) => {
      repository.saveAssets(backup.assets);
      writeValuationHistory(backup.valuationHistory);
      setAssets(backup.assets);
      setValuationHistory(backup.valuationHistory);
      setFxKrw(null);
    },
    [repository],
  );

  const computation = useMemo(
    () => computePortfolio(assets, fxKrw),
    [assets, fxKrw],
  );

  const value = useMemo<PortfolioContextValue>(
    () => ({
      ready,
      assets,
      fxKrw,
      setFxKrw,
      valuationHistory,
      setValuationHistory,
      recordValuationSnapshot,
      computation,
      addAsset,
      updateAsset,
      deleteAsset,
      importPortfolioBackup,
    }),
    [
      ready,
      assets,
      fxKrw,
      valuationHistory,
      computation,
      addAsset,
      updateAsset,
      deleteAsset,
      recordValuationSnapshot,
      importPortfolioBackup,
    ],
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error("usePortfolio는 PortfolioProvider 안에서만 사용할 수 있습니다.");
  }
  return ctx;
}
