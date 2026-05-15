"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { allocationByAssetType } from "@/lib/calculations";
import { ASSET_TYPE_LABELS } from "@/lib/constants";
import { usePortfolio } from "@/context/portfolio-context";
import { formatCurrency } from "@/lib/format";
import {
  amountInKrw,
  EMPTY_FX_KRW,
  fxCoversPortfolioCurrencies,
} from "@/lib/portfolio-krw-fx";
import type { AssetWithMetrics } from "@/types/portfolio";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** 자산·유형 파이 — Asana Energizing 톤(Med 파스텔 + Core, 10색 순환) */
const PIE_PASTEL_PALETTE = [
  "#9DFBE8",
  "#80E6FF",
  "#D0BBFF",
  "#FFE87F",
  "#FFB6C8",
  "#3BE8B0",
  "#1AAFDB",
  "#6A67CE",
  "#FFB900",
  "#FC6368",
] as const;

function pieSliceFill(index: number): string {
  return PIE_PASTEL_PALETTE[index % PIE_PASTEL_PALETTE.length]!;
}

function pieTooltipContent(chartsUseKrw: boolean, pieTotal: number) {
  function PieTooltip(props: TooltipContentProps<number, string>) {
    const { active, payload } = props;
    if (!active || !payload?.length) return null;
    const entry = payload[0];
    if (!entry) return null;
    const row = entry.payload as { label?: string; currency?: string };
    const rawVal = entry.value;
    const v =
      typeof rawVal === "number"
        ? rawVal
        : Array.isArray(rawVal)
          ? Number(rawVal[0])
          : Number(rawVal);
    const title =
      row?.label?.trim() || (typeof entry.name === "string" ? entry.name : "—");
    const cur = row?.currency;
    const amount =
      chartsUseKrw ||
      cur === "KRW" ||
      cur === "USD" ||
      cur === "JPY" ||
      cur === "EUR"
        ? formatCurrency(v, (cur ?? "KRW") as "KRW" | "USD" | "JPY" | "EUR")
        : new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(v);
    const share =
      pieTotal > 0 && Number.isFinite(v)
        ? ` · 전체의 ${((v / pieTotal) * 100).toFixed(1)}%`
        : "";
    return (
      <div className="rounded-md border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
        <p className="font-medium leading-snug text-foreground">{title}</p>
        <p className="mt-0.5 tabular-nums text-muted-foreground">
          {amount}
          {share}
        </p>
      </div>
    );
  }
  PieTooltip.displayName = "PieTooltip";
  return PieTooltip;
}

export function PortfolioCharts({
  assetsWithMetrics,
}: {
  assetsWithMetrics: AssetWithMetrics[];
}) {
  const { fxKrw } = usePortfolio();
  const fx = fxKrw ?? EMPTY_FX_KRW;
  const chartsUseKrw =
    assetsWithMetrics.length > 0 &&
    fxCoversPortfolioCurrencies(assetsWithMetrics, fx);

  const byAsset = assetsWithMetrics
    .filter((a) => {
      if (chartsUseKrw) {
        const k = amountInKrw(a.currentEvaluation, a.currency, fx);
        return (k ?? 0) > 0;
      }
      return a.currentEvaluation > 0;
    })
    .map((a) => {
      const value = chartsUseKrw
        ? amountInKrw(a.currentEvaluation, a.currency, fx)!
        : a.currentEvaluation;
      return {
        id: a.id,
        name: a.name,
        ticker: a.ticker,
        label: `${a.name} (${a.ticker})`,
        value,
        currency: chartsUseKrw ? ("KRW" as const) : a.currency,
      };
    });

  const byTypeRaw = allocationByAssetType(assetsWithMetrics, fxKrw).filter(
    (x) => x.value > 0,
  );
  const byType = byTypeRaw.map((row) => ({
    ...row,
    label: ASSET_TYPE_LABELS[row.type as keyof typeof ASSET_TYPE_LABELS] ?? row.type,
  }));

  const assetPieTotal = useMemo(
    () => byAsset.reduce((s, x) => s + x.value, 0),
    [byAsset],
  );
  const typePieTotal = useMemo(
    () => byType.reduce((s, x) => s + x.value, 0),
    [byType],
  );

  const assetPieTooltip = useMemo(
    () => pieTooltipContent(chartsUseKrw, assetPieTotal),
    [chartsUseKrw, assetPieTotal],
  );
  const typePieTooltip = useMemo(
    () => pieTooltipContent(chartsUseKrw, typePieTotal),
    [chartsUseKrw, typePieTotal],
  );

  const pnlBars = useMemo(() => {
    return [...assetsWithMetrics]
      .map((a) => {
        const pnlKrw = chartsUseKrw
          ? amountInKrw(a.profitLoss, a.currency, fx)
          : null;
        const profitLoss = chartsUseKrw ? (pnlKrw ?? 0) : a.profitLoss;
        return {
          id: a.id,
          label: a.ticker,
          nameLine: `${a.name} (${a.ticker})`,
          profitLoss,
          currency: chartsUseKrw ? ("KRW" as const) : a.currency,
        };
      })
      .filter((row) => row.profitLoss !== 0)
      .sort((a, b) => Math.abs(b.profitLoss) - Math.abs(a.profitLoss))
      .slice(0, 16);
  }, [assetsWithMetrics, chartsUseKrw, fx]);

  const empty = assetsWithMetrics.length === 0;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>자산별 비중</CardTitle>
          <CardDescription>
            {chartsUseKrw
              ? "원화 환산 평가액 기준으로 각 종목 비중입니다."
              : "현재 평가액 기준으로 각 보유 종목이 차지하는 비율입니다. 통화가 섞이면 원화 환율을 받은 뒤 정확해집니다."}
          </CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {empty || byAsset.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              평가액이 0보다 큰 종목을 추가하면 차트가 표시됩니다.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byAsset}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {byAsset.map((_, i) => (
                    <Cell key={byAsset[i]!.id} fill={pieSliceFill(i)} />
                  ))}
                </Pie>
                <Tooltip content={assetPieTooltip as never} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>유형별 비중</CardTitle>
          <CardDescription>
            {chartsUseKrw
              ? "원화 환산 평가액 기준으로 유형별 비중입니다."
              : "자산 유형(주식·ETF 등)별로 평가액이 얼마나 분포하는지 보여줍니다."}
          </CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {empty || byType.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              평가액이 0보다 큰 종목을 추가하면 차트가 표시됩니다.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byType}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {byType.map((_, i) => (
                    <Cell key={byType[i]!.type} fill={pieSliceFill(i)} />
                  ))}
                </Pie>
                <Tooltip content={typePieTooltip as never} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>자산별 손익</CardTitle>
          <CardDescription>
            {chartsUseKrw
              ? "보유별 손익을 원화로 환산한 뒤, 절대값이 큰 순으로 상위 16개입니다."
              : "보유별 손익 절대값 기준 상위 16개입니다. 통화가 섞인 경우 시세 새로고침으로 환율을 받으면 원화로 비교됩니다."}
          </CardDescription>
        </CardHeader>
        <CardContent className="h-80">
          {empty ? (
            <p className="text-sm text-muted-foreground">
              자산을 추가하면 손익 막대 그래프가 표시됩니다.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pnlBars} margin={{ top: 8, right: 8, left: 0, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/80" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11 }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={48}
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) =>
                    new Intl.NumberFormat(undefined, {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    }).format(Number(v))
                  }
                />
                <Tooltip
                  formatter={(value, _name, item) => {
                    const n = typeof value === "number" ? value : Number(value);
                    const p = (
                      item as {
                        payload?: {
                          currency?: string;
                          nameLine?: string;
                        };
                      }
                    )?.payload;
                    const cur = p?.currency;
                    const title = p?.nameLine?.trim() || "손익";
                    if (
                      cur === "KRW" ||
                      cur === "USD" ||
                      cur === "JPY" ||
                      cur === "EUR"
                    ) {
                      return [formatCurrency(n, cur), title];
                    }
                    return [n, title];
                  }}
                />
                <Bar dataKey="profitLoss" radius={[4, 4, 0, 0]}>
                  {pnlBars.map((row) => (
                    <Cell
                      key={row.id}
                      fill={
                        row.profitLoss >= 0
                          ? "oklch(0.65 0.17 150)"
                          : "oklch(0.58 0.22 25)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
