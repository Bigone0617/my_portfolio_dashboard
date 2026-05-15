import {
  amountInKrw,
  EMPTY_FX_KRW,
  fxCoversPortfolioCurrencies,
  type FxKrwSnapshot,
} from "@/lib/portfolio-krw-fx";
import type {
  AssetWithMetrics,
  PortfolioAsset,
  PortfolioComputation,
  PortfolioSummary,
} from "@/types/portfolio";

function computeMetricsForAsset(
  asset: PortfolioAsset,
  weightNumerator: number,
  weightDenominator: number,
): Omit<AssetWithMetrics, keyof PortfolioAsset> {
  const quantity = Number.isFinite(asset.quantity) ? asset.quantity : 0;
  const averagePrice = Number.isFinite(asset.averagePrice)
    ? asset.averagePrice
    : 0;
  const currentPrice = Number.isFinite(asset.currentPrice)
    ? asset.currentPrice
    : 0;

  const investedAmount = quantity * averagePrice;
  const currentEvaluation = quantity * currentPrice;
  const profitLoss = currentEvaluation - investedAmount;

  const returnRate =
    investedAmount > 0 ? (profitLoss / investedAmount) * 100 : null;

  const portfolioWeight =
    weightDenominator > 0
      ? (weightNumerator / weightDenominator) * 100
      : null;

  return {
    investedAmount,
    currentEvaluation,
    profitLoss,
    returnRate,
    portfolioWeight,
  };
}

export function computePortfolio(
  assets: PortfolioAsset[],
  fxKrw?: FxKrwSnapshot | null,
): PortfolioComputation {
  const safeAssets = Array.isArray(assets) ? assets : [];
  const fx = fxKrw ?? EMPTY_FX_KRW;

  /** 통화별 환율이 모두 있으면 비중·분모를 원화 평가액 기준으로 씀 */
  const useKrwForWeights =
    safeAssets.length > 0 && fxCoversPortfolioCurrencies(safeAssets, fx);

  let weightDenominator = 0;
  const weightNumerators: number[] = [];

  for (const a of safeAssets) {
    const q = Number.isFinite(a.quantity) ? a.quantity : 0;
    const p = Number.isFinite(a.currentPrice) ? a.currentPrice : 0;
    const evalNative = q * p;
    const num = useKrwForWeights
      ? amountInKrw(evalNative, a.currency, fx)!
      : evalNative;
    weightNumerators.push(num);
    weightDenominator += num;
  }

  const totalCurrentEvaluation = safeAssets.reduce((sum, a) => {
    const q = Number.isFinite(a.quantity) ? a.quantity : 0;
    const p = Number.isFinite(a.currentPrice) ? a.currentPrice : 0;
    return sum + q * p;
  }, 0);

  const assetsWithMetrics: AssetWithMetrics[] = safeAssets.map((asset, i) => ({
    ...asset,
    ...computeMetricsForAsset(
      asset,
      weightNumerators[i]!,
      weightDenominator,
    ),
  }));

  const totalInvested = assetsWithMetrics.reduce(
    (sum, a) => sum + a.investedAmount,
    0,
  );

  const totalProfitLoss = assetsWithMetrics.reduce(
    (sum, a) => sum + a.profitLoss,
    0,
  );

  const totalReturnRate =
    totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : null;

  const candidatesForBestWorst = assetsWithMetrics.filter(
    (a) => a.investedAmount > 0 && a.returnRate !== null,
  );

  let bestAsset: AssetWithMetrics | null = null;
  let worstAsset: AssetWithMetrics | null = null;

  if (candidatesForBestWorst.length > 0) {
    bestAsset = candidatesForBestWorst.reduce((best, cur) => {
      if (best.returnRate === null || cur.returnRate === null) return best;
      return cur.returnRate > best.returnRate ? cur : best;
    });

    worstAsset = candidatesForBestWorst.reduce((worst, cur) => {
      if (worst.returnRate === null || cur.returnRate === null) return worst;
      return cur.returnRate < worst.returnRate ? cur : worst;
    });
  }

  const summary: PortfolioSummary = {
    totalInvested,
    totalCurrentEvaluation,
    totalProfitLoss,
    totalReturnRate,
    assetCount: safeAssets.length,
    bestAsset,
    worstAsset,
  };

  return { assetsWithMetrics, summary };
}

export function allocationByAssetType(
  assetsWithMetrics: AssetWithMetrics[],
  fxKrw?: FxKrwSnapshot | null,
): { type: string; value: number }[] {
  const fx = fxKrw ?? EMPTY_FX_KRW;
  const useKrw =
    assetsWithMetrics.length > 0 &&
    fxCoversPortfolioCurrencies(assetsWithMetrics, fx);

  const map = new Map<string, number>();
  for (const a of assetsWithMetrics) {
    const add = useKrw
      ? amountInKrw(a.currentEvaluation, a.currency, fx) ?? 0
      : a.currentEvaluation;
    map.set(a.assetType, (map.get(a.assetType) ?? 0) + add);
  }
  return Array.from(map.entries()).map(([type, value]) => ({ type, value }));
}
