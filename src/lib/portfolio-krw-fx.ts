import type { Currency, PortfolioAsset } from "@/types/portfolio";

/** 앱에서 쓰는 1 단위당 원화 환산용 스냅샷 (시세 API에서 채움) */
export type FxKrwSnapshot = {
  usdKrw: number | null;
  eurKrw: number | null;
  jpyKrw: number | null;
};

/** 환율 미수신 시 `amountInKrw` 등에 넘기는 기본값 */
export const EMPTY_FX_KRW: FxKrwSnapshot = {
  usdKrw: null,
  eurKrw: null,
  jpyKrw: null,
};

function krwMultiplier(currency: Currency, fx: FxKrwSnapshot): number | null {
  if (currency === "KRW") return 1;
  if (currency === "USD") {
    return fx.usdKrw != null && Number.isFinite(fx.usdKrw) && fx.usdKrw > 0
      ? fx.usdKrw
      : null;
  }
  if (currency === "EUR") {
    return fx.eurKrw != null && Number.isFinite(fx.eurKrw) && fx.eurKrw > 0
      ? fx.eurKrw
      : null;
  }
  if (currency === "JPY") {
    return fx.jpyKrw != null && Number.isFinite(fx.jpyKrw) && fx.jpyKrw > 0
      ? fx.jpyKrw
      : null;
  }
  return null;
}

/** 포트에 있는 모든 통화에 대해 원화로 곱할 환율이 준비됐는지 */
export function fxCoversPortfolioCurrencies(
  assets: PortfolioAsset[],
  fx: FxKrwSnapshot,
): boolean {
  const currencies = new Set(assets.map((a) => a.currency));
  for (const c of currencies) {
    if (krwMultiplier(c, fx) == null) return false;
  }
  return true;
}

/**
 * 보유 통화별로 KRW로 환산한 뒤 합산한 총투입·총평가·총손익·총수익률.
 * 환율이 하나라도 비면 `null`.
 */
export function summarizePortfolioInKrw(
  assets: PortfolioAsset[],
  fx: FxKrwSnapshot,
): {
  totalInvestedKrw: number;
  totalCurrentKrw: number;
  totalPnlKrw: number;
  totalReturnRate: number | null;
} | null {
  if (assets.length === 0) return null;
  if (!fxCoversPortfolioCurrencies(assets, fx)) return null;

  let inv = 0;
  let cur = 0;
  for (const a of assets) {
    const m = krwMultiplier(a.currency, fx)!;
    const q = Number.isFinite(a.quantity) ? a.quantity : 0;
    const avg = Number.isFinite(a.averagePrice) ? a.averagePrice : 0;
    const cp = Number.isFinite(a.currentPrice) ? a.currentPrice : 0;
    inv += q * avg * m;
    cur += q * cp * m;
  }
  const pnl = cur - inv;
  const totalReturnRate = inv > 0 ? (pnl / inv) * 100 : null;
  return {
    totalInvestedKrw: inv,
    totalCurrentKrw: cur,
    totalPnlKrw: pnl,
    totalReturnRate,
  };
}

/** 자산 통화 금액을 원화로. 해당 통화 환율이 없으면 `null`(KRW는 항상 가능). */
export function amountInKrw(
  amount: number,
  currency: Currency,
  fx: FxKrwSnapshot | null,
): number | null {
  if (!Number.isFinite(amount)) return null;
  if (currency === "KRW") return amount;
  if (!fx) return null;
  const m = krwMultiplier(currency, fx);
  if (m == null) return null;
  return amount * m;
}
