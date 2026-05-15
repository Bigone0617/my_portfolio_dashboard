import type { AssetType, Currency } from "@/types/portfolio";

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  stock_kr: "한국 주식",
  stock_us: "미국 주식",
  etf: "ETF",
  crypto: "암호화폐",
  cash: "현금",
  other: "기타",
};

export const ASSET_TYPE_OPTIONS: { value: AssetType; label: string }[] = (
  Object.entries(ASSET_TYPE_LABELS) as [AssetType, string][]
).map(([value, label]) => ({ value, label }));

export const CURRENCY_OPTIONS: { value: Currency; label: string }[] = [
  { value: "KRW", label: "KRW (원)" },
  { value: "USD", label: "USD (달러)" },
  { value: "JPY", label: "JPY (엔)" },
  { value: "EUR", label: "EUR (유로)" },
];
