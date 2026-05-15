"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { usePortfolio } from "@/context/portfolio-context";
import { formatKrwPerUsd } from "@/lib/format";
import {
  assetsWithQuotePrices,
  totalEvaluationKrw,
} from "@/lib/quote-snapshot";
import type { FxKrwSnapshot } from "@/lib/portfolio-krw-fx";
import type { PortfolioAsset } from "@/types/portfolio";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const AUTO_KEY = "portfolio:auto-quote";
const AUTO_MS = 30_000;

type QuoteResult = {
  id: string;
  price?: number;
  symbol?: string;
  skipped?: boolean;
  error?: string;
};

function pickFx(raw: unknown): FxKrwSnapshot {
  const n = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;
  if (!raw || typeof raw !== "object") {
    return { usdKrw: null, eurKrw: null, jpyKrw: null };
  }
  const o = raw as Record<string, unknown>;
  return {
    usdKrw: n(o.usdKrw),
    eurKrw: n(o.eurKrw),
    jpyKrw: n(o.jpyKrw),
  };
}

function assetLabel(a: PortfolioAsset | undefined) {
  if (!a) return "(알 수 없음)";
  return `${a.name} (${a.ticker})`;
}

export function QuoteRefreshControls({
  assets,
  updateAsset,
  className,
  compact,
}: {
  assets: PortfolioAsset[];
  updateAsset: (id: string, patch: Partial<PortfolioAsset>) => void;
  className?: string;
  compact?: boolean;
}) {
  const { setFxKrw, recordValuationSnapshot } = usePortfolio();
  const [loading, setLoading] = useState(false);
  const [statusLine, setStatusLine] = useState<string | null>(null);
  const [detailLines, setDetailLines] = useState<
    { kind: "skip" | "fail"; text: string }[]
  >([]);
  const [auto, setAuto] = useState(false);
  const assetsRef = useRef(assets);

  useEffect(() => {
    assetsRef.current = assets;
  }, [assets]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    queueMicrotask(() => {
      setAuto(window.localStorage.getItem(AUTO_KEY) === "1");
    });
  }, []);

  const persistAuto = useCallback((v: boolean) => {
    setAuto(v);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(AUTO_KEY, v ? "1" : "0");
    }
  }, []);

  const refresh = useCallback(async () => {
    const list = assetsRef.current;
    if (list.length === 0) return;

    setLoading(true);
    setStatusLine(null);
    setDetailLines([]);

    const byId = new Map(list.map((a) => [a.id, a] as const));

    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assets: list.map((a) => ({
            id: a.id,
            ticker: a.ticker,
            assetType: a.assetType,
            currency: a.currency,
            country: a.country,
            krListing: a.krListing,
          })),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        results?: QuoteResult[];
        fx?: unknown;
        finnhubConfigured?: boolean;
      };

      if (!res.ok || !data.ok) {
        const base = data.error ?? "시세 요청에 실패했습니다.";
        if (res.status === 503 && data.finnhubConfigured === false) {
          setStatusLine(
            `${base} Vercel 대시보드에서 Production 환경에 키를 넣은 뒤 반드시 Redeploy 하세요.`,
          );
        } else if (res.status === 504 || res.status === 408) {
          setStatusLine(
            `${base} 종목이 많으면 서버 시간 제한(약 10초)에 걸릴 수 있습니다. 잠시 후 다시 시도하거나 자산 수를 줄여 보세요.`,
          );
        } else {
          setStatusLine(base);
        }
        return;
      }

      if (data.finnhubConfigured === false) {
        const hasIntl = list.some(
          (a) =>
            a.assetType !== "crypto" &&
            a.assetType !== "cash" &&
            a.assetType !== "other" &&
            a.currency !== "KRW",
        );
        if (hasIntl) {
          setDetailLines([
            {
              kind: "fail",
              text: "서버에 FINNHUB_API_KEY가 없습니다. 해외 종목 시세는 반영되지 않을 수 있습니다.",
            },
          ]);
        }
      }

      const fx = pickFx(data.fx);
      setFxKrw(fx);

      const results = data.results ?? [];
      let ok = 0;
      const details: { kind: "skip" | "fail"; text: string }[] = [];

      for (const r of results) {
        const a = byId.get(r.id);
        const label = assetLabel(a);

        if (r.skipped) {
          const reason = r.error ?? "시세 API를 쓰지 않는 유형입니다.";
          details.push({
            kind: "skip",
            text: `건너뜀 · ${label} — ${reason}`,
          });
          continue;
        }

        if (typeof r.price === "number" && Number.isFinite(r.price)) {
          updateAsset(r.id, { currentPrice: r.price });
          ok += 1;
        } else {
          const sym = r.symbol ? ` [Finnhub: ${r.symbol}]` : "";
          const reason = r.error ?? "가격을 받지 못했습니다.";
          details.push({
            kind: "fail",
            text: `실패 · ${label}${sym} — ${reason}`,
          });
        }
      }

      const parts = [`${ok}건 현재가 반영`];
      const skipN = details.filter((d) => d.kind === "skip").length;
      const failN = details.filter((d) => d.kind === "fail").length;
      if (failN) parts.push(`실패 ${failN}건`);
      if (skipN) parts.push(`건너뜀 ${skipN}건`);
      const fxBits: string[] = [];
      if (fx.usdKrw != null) fxBits.push(`USD/KRW ${formatKrwPerUsd(fx.usdKrw)}`);
      if (fx.eurKrw != null) fxBits.push(`EUR/KRW ${formatKrwPerUsd(fx.eurKrw)}`);
      if (fx.jpyKrw != null) fxBits.push(`JPY/KRW ${formatKrwPerUsd(fx.jpyKrw)}`);
      if (fxBits.length) parts.push(fxBits.join(" · "));
      setStatusLine(parts.join(" · "));
      setDetailLines(details);

      const patched = assetsWithQuotePrices(list, results);
      const totalKrw = totalEvaluationKrw(patched, fx);
      if (totalKrw != null) {
        recordValuationSnapshot(totalKrw);
      }
    } catch {
      setStatusLine(
        "네트워크 오류로 시세를 가져오지 못했습니다. Vercel 배포 URL에서 /api/quotes 를 열어 finnhubConfigured 가 true 인지 확인해 보세요.",
      );
    } finally {
      setLoading(false);
    }
  }, [updateAsset, setFxKrw, recordValuationSnapshot]);

  useEffect(() => {
    if (!auto || assets.length === 0) return;
    const t = window.setInterval(() => {
      void refresh();
    }, AUTO_MS);
    return () => window.clearInterval(t);
  }, [auto, assets.length, refresh]);

  if (assets.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border bg-muted/30 p-3",
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" disabled={loading} onClick={() => void refresh()}>
            {loading ? "시세 불러오는 중…" : "시세 새로고침"}
          </Button>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              className="size-4 rounded border-input accent-primary"
              checked={auto}
              onChange={(e) => {
                const v = e.target.checked;
                persistAuto(v);
                if (v) void refresh();
              }}
            />
            {compact ? `자동(${AUTO_MS / 1000}초)` : `${AUTO_MS / 1000}초마다 자동 갱신`}
          </label>
        </div>
        <p className="text-xs text-muted-foreground sm:max-w-md sm:text-right">
          국내 주식(.KS/.KQ)은 Yahoo Finance를 먼저 사용합니다(Finnhub 무료
          플랜 403 회피). 암호화폐는 업비트, 해외·일부 ETF는 Finnhub 후 Yahoo
          폴백입니다. 해외가 있을 때만{" "}
          <code className="rounded bg-muted px-1">FINNHUB_API_KEY</code>가
          필요합니다. USD·EUR·엔 대비 원화 환율은 같은 요청에서 Frankfurter
          또는 ExchangeRate-API 무료 호스트를 쓰고, 부족할 때만 Yahoo(
          <code className="rounded bg-muted px-0.5">USDKRW=X</code> 등)로
          채워 합계에 반영합니다.
        </p>
      </div>
      {statusLine ? (
        <div className="space-y-2" role="status">
          <p className="text-sm text-foreground">{statusLine}</p>
          {detailLines.length > 0 ? (
            <ul className="space-y-1.5 border-l-2 border-muted-foreground/25 pl-3 text-sm">
              {detailLines.map((d, i) => (
                <li
                  key={i}
                  className={cn(
                    "leading-snug",
                    d.kind === "fail"
                      ? "text-destructive"
                      : "text-muted-foreground",
                  )}
                >
                  {d.text}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
