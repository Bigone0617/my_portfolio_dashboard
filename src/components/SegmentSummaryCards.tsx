"use client";

import { useMemo } from "react";

import { usePortfolio } from "@/context/portfolio-context";
import { formatCurrency, formatPercent } from "@/lib/format";
import type { FxKrwSnapshot } from "@/lib/portfolio-krw-fx";
import {
  fxCoversPortfolioCurrencies,
  summarizePortfolioInKrw,
} from "@/lib/portfolio-krw-fx";
import type { AssetType, AssetWithMetrics } from "@/types/portfolio";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const SEGMENTS: { type: AssetType; label: string }[] = [
  { type: "stock_kr", label: "한국 주식" },
  { type: "stock_us", label: "미국 주식" },
  { type: "crypto", label: "암호화폐" },
];

const FX_HINT =
  "시세 새로고침 시 받은 환율로 원화 환산한 합계입니다.";

function plTone(v: number) {
  if (v > 0) return "text-emerald-600 dark:text-emerald-400";
  if (v < 0) return "text-rose-600 dark:text-rose-400";
  return "";
}

type SegmentRow = {
  label: string;
  count: number;
  invested: string;
  current: string;
  pnl: string;
  pnlValue: number;
  returnRate: string;
  hint?: string;
};

function buildSegmentRow(
  label: string,
  rows: AssetWithMetrics[],
  fxKrw: FxKrwSnapshot | null,
): SegmentRow {
  if (rows.length === 0) {
    return {
      label,
      count: 0,
      invested: "—",
      current: "—",
      pnl: "—",
      pnlValue: 0,
      returnRate: "—",
    };
  }

  const krw = fxKrw != null ? summarizePortfolioInKrw(rows, fxKrw) : null;

  if (krw != null) {
    return {
      label,
      count: rows.length,
      invested: formatCurrency(krw.totalInvestedKrw, "KRW"),
      current: formatCurrency(krw.totalCurrentKrw, "KRW"),
      pnl: formatCurrency(krw.totalPnlKrw, "KRW"),
      pnlValue: krw.totalPnlKrw,
      returnRate: formatPercent(krw.totalReturnRate),
      hint: FX_HINT,
    };
  }

  const needsFx =
    rows.some((a) => a.currency !== "KRW") &&
    (fxKrw == null || !fxCoversPortfolioCurrencies(rows, fxKrw));

  const inv = rows.reduce((s, a) => s + a.investedAmount, 0);
  const cur = rows.reduce((s, a) => s + a.currentEvaluation, 0);
  const pnl = cur - inv;
  const rr = inv > 0 ? (pnl / inv) * 100 : null;

  const fmt = (n: number) =>
    new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n);

  return {
    label,
    count: rows.length,
    invested: fmt(inv),
    current: fmt(cur),
    pnl: fmt(pnl),
    pnlValue: pnl,
    returnRate: formatPercent(rr),
    hint: needsFx
      ? "달러 등 환율이 필요합니다. 시세 새로고침 후 원화로 표시됩니다."
      : undefined,
  };
}

function SegmentMetric({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-0.5 font-heading text-base font-semibold tabular-nums tracking-tight",
          valueClassName,
        )}
      >
        {value}
      </p>
    </div>
  );
}

function SegmentCard({ row }: { row: SegmentRow }) {
  const tone = row.count > 0 ? plTone(row.pnlValue) : undefined;
  return (
    <Card size="sm">
      <CardHeader className="pb-2">
        <CardTitle className="font-heading text-base font-semibold">
          {row.label}
        </CardTitle>
        <CardDescription>
          {row.count > 0 ? `보유 ${row.count}건` : "보유 없음"}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
        <SegmentMetric label="투입 금액" value={row.invested} />
        <SegmentMetric label="평가액" value={row.current} />
        <SegmentMetric label="손익" value={row.pnl} valueClassName={tone} />
        <SegmentMetric label="수익률" value={row.returnRate} valueClassName={tone} />
        {row.hint ? (
          <p className="col-span-2 text-xs leading-snug text-muted-foreground">
            {row.hint}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function SegmentSummaryCards({
  assetsWithMetrics,
}: {
  assetsWithMetrics: AssetWithMetrics[];
}) {
  const { fxKrw } = usePortfolio();

  const segments = useMemo(
    () =>
      SEGMENTS.map(({ type, label }) => ({
        key: type,
        row: buildSegmentRow(
          label,
          assetsWithMetrics.filter((a) => a.assetType === type),
          fxKrw,
        ),
      })),
    [assetsWithMetrics, fxKrw],
  );

  const hasAny = segments.some((s) => s.row.count > 0);
  if (!hasAny) return null;

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-heading text-sm font-medium text-muted-foreground">
        유형별 요약 (원화)
      </h2>
      <div className="grid gap-3 md:grid-cols-3">
        {segments.map(({ key, row }) => (
          <SegmentCard key={key} row={row} />
        ))}
      </div>
    </div>
  );
}
