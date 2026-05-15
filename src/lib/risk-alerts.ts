import { allocationByAssetType } from "@/lib/calculations";
import { ASSET_TYPE_LABELS } from "@/lib/constants";
import {
  amountInKrw,
  EMPTY_FX_KRW,
  fxCoversPortfolioCurrencies,
  type FxKrwSnapshot,
} from "@/lib/portfolio-krw-fx";
import type { PortfolioComputation } from "@/types/portfolio";

export type RiskAlert = {
  id: string;
  message: string;
};

export function computeRiskAlerts(
  { assetsWithMetrics, summary }: PortfolioComputation,
  fxKrw?: FxKrwSnapshot | null,
): RiskAlert[] {
  const alerts: RiskAlert[] = [];
  const fx = fxKrw ?? EMPTY_FX_KRW;
  const covers =
    assetsWithMetrics.length > 0 &&
    fxCoversPortfolioCurrencies(assetsWithMetrics, fx);

  const totalForPct = covers
    ? assetsWithMetrics.reduce(
        (s, a) => s + (amountInKrw(a.currentEvaluation, a.currency, fx) ?? 0),
        0,
      )
    : summary.totalCurrentEvaluation;

  if (totalForPct <= 0 || assetsWithMetrics.length === 0) {
    return alerts;
  }

  const basisLabel = covers ? "원화 환산 평가액 기준" : "현재 평가액 기준";

  for (const asset of assetsWithMetrics) {
    const w = asset.portfolioWeight ?? 0;
    if (w > 30) {
      alerts.push({
        id: `concentration-asset-${asset.id}`,
        message: `${asset.name} (${asset.ticker}) 비중이 ${basisLabel} 약 ${w.toFixed(1)}%입니다. 집중도 점검용 알림이며 매매 권유가 아닙니다.`,
      });
    }
  }

  const typeAlloc = allocationByAssetType(assetsWithMetrics, fxKrw);
  for (const row of typeAlloc) {
    const pct = (row.value / totalForPct) * 100;
    if (pct > 80) {
      alerts.push({
        id: `concentration-type-${row.type}`,
        message: `${ASSET_TYPE_LABELS[row.type as keyof typeof ASSET_TYPE_LABELS] ?? row.type} 비중이 ${basisLabel}으로 약 ${pct.toFixed(1)}%입니다.`,
      });
    }
  }

  const cashEval = covers
    ? assetsWithMetrics
        .filter((a) => a.assetType === "cash")
        .reduce(
          (s, a) => s + (amountInKrw(a.currentEvaluation, a.currency, fx) ?? 0),
          0,
        )
    : assetsWithMetrics
        .filter((a) => a.assetType === "cash")
        .reduce((s, a) => s + a.currentEvaluation, 0) ?? 0;
  const cashPct = (cashEval / totalForPct) * 100;
  if (cashPct < 5) {
    alerts.push({
      id: "low-cash",
      message: `현금 비중이 ${basisLabel}으로 약 ${cashPct.toFixed(1)}%입니다. (기준: 5%)`,
    });
  }

  for (const asset of assetsWithMetrics) {
    if (asset.returnRate !== null && asset.returnRate < -20) {
      alerts.push({
        id: `drawdown-${asset.id}`,
        message: `${asset.name} (${asset.ticker})의 투입 대비 수익률이 약 ${asset.returnRate.toFixed(1)}%입니다. (기준: -20%)`,
      });
    }
  }

  return alerts;
}
