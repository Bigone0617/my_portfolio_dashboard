export type AssetType =
  | "stock_kr"
  | "stock_us"
  | "etf"
  | "crypto"
  | "cash"
  | "other";

export type Currency = "KRW" | "USD" | "JPY" | "EUR";

/** 한국 주식·원화 ETF 시 Finnhub 심볼 접미사 (티커에 .KS/.KQ가 없을 때 사용) */
export type KrListingSuffix = "KS" | "KQ";

export type PortfolioAsset = {
  id: string;
  name: string;
  ticker: string;
  assetType: AssetType;
  country: string;
  sector?: string;
  /** 한국 주식/원화 ETF: 시세용. 없으면 코스피(.KS)로 간주 */
  krListing?: KrListingSuffix;
  quantity: number;
  averagePrice: number;
  currentPrice: number;
  currency: Currency;
  memo?: string;
  createdAt: string;
  updatedAt: string;
};

export type ComputedAssetMetrics = {
  investedAmount: number;
  currentEvaluation: number;
  profitLoss: number;
  returnRate: number | null;
  portfolioWeight: number | null;
};

export type AssetWithMetrics = PortfolioAsset & ComputedAssetMetrics;

export type PortfolioSummary = {
  totalInvested: number;
  totalCurrentEvaluation: number;
  totalProfitLoss: number;
  totalReturnRate: number | null;
  assetCount: number;
  bestAsset: AssetWithMetrics | null;
  worstAsset: AssetWithMetrics | null;
};

export type PortfolioComputation = {
  assetsWithMetrics: AssetWithMetrics[];
  summary: PortfolioSummary;
};
