"use client";

import { cn } from "@/lib/utils";
import { ASSET_TYPE_LABELS } from "@/lib/constants";
import { usePortfolio } from "@/context/portfolio-context";
import {
  formatAmountForTotals,
  formatCurrency,
  formatPercent,
  getUniformCurrency,
} from "@/lib/format";
import {
  fxCoversPortfolioCurrencies,
  summarizePortfolioInKrw,
} from "@/lib/portfolio-krw-fx";
import type { AssetWithMetrics, PortfolioAsset, PortfolioSummary } from "@/types/portfolio";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FX_HINT =
  "각 자산 통화를 시세 새로고침 시 받은 환율(Frankfurter 등)로 원화에 곱한 뒤 합산했습니다. 갱신은 시세와 함께 이루어집니다.";

function Metric({
  label,
  value,
  hint,
  valueClassName,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  valueClassName?: string;
}) {
  return (
    <Card size="sm">
      <CardHeader className="pb-0">
        <CardDescription>{label}</CardDescription>
        <CardTitle
          className={cn(
            "font-heading text-xl font-semibold tracking-tight tabular-nums sm:text-2xl",
            valueClassName,
          )}
        >
          {value}
        </CardTitle>
        {hint ? (
          <p className="text-xs text-muted-foreground leading-snug">{hint}</p>
        ) : null}
      </CardHeader>
      <CardContent className="pt-0" />
    </Card>
  );
}

function bestWorstLine(asset: AssetWithMetrics | null, kind: "best" | "worst") {
  if (!asset) return "—";
  const label = `${asset.name} (${asset.ticker})`;
  const rr = formatPercent(asset.returnRate);
  return (
    <span className="flex flex-col gap-0.5">
      <span className="truncate font-medium text-foreground">{label}</span>
      <span
        className={cn(
          "text-sm tabular-nums",
          kind === "best" && asset.returnRate != null && asset.returnRate >= 0
            ? "text-emerald-600 dark:text-emerald-400"
            : "",
          kind === "worst" && asset.returnRate != null && asset.returnRate < 0
            ? "text-rose-600 dark:text-rose-400"
            : "",
        )}
      >
        수익률 {rr}
      </span>
      <span className="text-xs text-muted-foreground">
        {ASSET_TYPE_LABELS[asset.assetType]}
      </span>
    </span>
  );
}

export function SummaryCards({
  summary,
  assets,
}: {
  summary: PortfolioSummary;
  assets: PortfolioAsset[];
}) {
  const { fxKrw } = usePortfolio();
  const uniform = getUniformCurrency(assets);

  const krwTotals =
    fxKrw != null && assets.length > 0
      ? summarizePortfolioInKrw(assets, fxKrw)
      : null;

  const needsFxForTotals = (() => {
    const codes = new Set(assets.map((a) => a.currency));
    return codes.size > 1 || (codes.size === 1 && !codes.has("KRW"));
  })();

  const fxIncomplete =
    needsFxForTotals &&
    fxKrw != null &&
    !fxCoversPortfolioCurrencies(assets, fxKrw);

  const useKrwTotals = krwTotals != null;

  const invested = useKrwTotals
    ? { primary: formatCurrency(krwTotals.totalInvestedKrw, "KRW"), hint: FX_HINT }
    : formatAmountForTotals(summary.totalInvested, uniform);

  const current = useKrwTotals
    ? { primary: formatCurrency(krwTotals.totalCurrentKrw, "KRW"), hint: FX_HINT }
    : formatAmountForTotals(summary.totalCurrentEvaluation, uniform);

  const pnlKrw = useKrwTotals ? krwTotals.totalPnlKrw : summary.totalProfitLoss;

  const pnl = useKrwTotals
    ? { primary: formatCurrency(krwTotals.totalPnlKrw, "KRW"), hint: FX_HINT }
    : formatAmountForTotals(summary.totalProfitLoss, uniform);

  const pnlTone =
    pnlKrw > 0
      ? "text-emerald-600 dark:text-emerald-400"
      : pnlKrw < 0
        ? "text-rose-600 dark:text-rose-400"
        : "";

  const totalReturnDisplay = useKrwTotals
    ? formatPercent(krwTotals.totalReturnRate)
    : formatPercent(summary.totalReturnRate);

  const mixedHint =
    !useKrwTotals && uniform === null
      ? "통화가 섞여 있어 합계는 입력한 숫자를 그대로 더했습니다. 시세 새로고침으로 환율을 받으면 원화 합산으로 바뀝니다."
      : undefined;

  const investedOut =
    fxIncomplete && !useKrwTotals
      ? { ...invested, hint: mixedHint ?? invested.hint }
      : invested;
  const currentOut =
    fxIncomplete && !useKrwTotals
      ? { ...current, hint: mixedHint ?? current.hint }
      : current;
  const pnlOut =
    fxIncomplete && !useKrwTotals ? { ...pnl, hint: mixedHint ?? pnl.hint } : pnl;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label="총 투입 금액"
          value={investedOut.primary}
          hint={investedOut.hint}
        />
        <Metric
          label="총 평가액"
          value={currentOut.primary}
          hint={currentOut.hint}
        />
        <Metric
          label="총 손익"
          value={pnlOut.primary}
          hint={pnlOut.hint}
          valueClassName={pnlTone}
        />
        <Metric
          label="총 수익률"
          value={totalReturnDisplay}
          hint={useKrwTotals ? FX_HINT : undefined}
          valueClassName={pnlTone}
        />
        <Metric label="자산 수" value={summary.assetCount} />
        <Metric
          label="최고 수익률 자산"
          value={bestWorstLine(summary.bestAsset, "best")}
        />
        <Metric
          label="최저 수익률 자산"
          value={bestWorstLine(summary.worstAsset, "worst")}
        />
      </div>
    </div>
  );
}
