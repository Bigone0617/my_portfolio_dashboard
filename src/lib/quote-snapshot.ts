import type { FxKrwSnapshot } from "@/lib/portfolio-krw-fx";
import { summarizePortfolioInKrw } from "@/lib/portfolio-krw-fx";
import type { PortfolioAsset } from "@/types/portfolio";

type QuotePriceResult = {
  id: string;
  price?: number;
  skipped?: boolean;
};

/** 시세 응답을 반영한 자산 목록(상태 커밋 전 계산용) */
export function assetsWithQuotePrices(
  assets: PortfolioAsset[],
  results: QuotePriceResult[],
): PortfolioAsset[] {
  const prices = new Map<string, number>();
  for (const r of results) {
    if (r.skipped) continue;
    if (typeof r.price === "number" && Number.isFinite(r.price) && r.price >= 0) {
      prices.set(r.id, r.price);
    }
  }
  return assets.map((a) => {
    const p = prices.get(a.id);
    return p != null ? { ...a, currentPrice: p } : a;
  });
}

/** 환율이 맞으면 원화 총 평가액, 아니면 `null` */
export function totalEvaluationKrw(
  assets: PortfolioAsset[],
  fx: FxKrwSnapshot,
): number | null {
  const s = summarizePortfolioInKrw(assets, fx);
  return s?.totalCurrentKrw ?? null;
}
