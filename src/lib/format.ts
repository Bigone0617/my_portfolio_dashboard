import type { Currency, PortfolioAsset } from "@/types/portfolio";

const currencyLocales: Record<Currency, string> = {
  KRW: "ko-KR",
  USD: "en-US",
  JPY: "ja-JP",
  EUR: "de-DE",
};

export function formatCurrency(value: number, currency: Currency): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(currencyLocales[currency], {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "KRW" || currency === "JPY" ? 0 : 2,
  }).format(value);
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(undefined, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatPercent(rate: number | null, fractionDigits = 2): string {
  if (rate === null || !Number.isFinite(rate)) return "—";
  return `${rate.toFixed(fractionDigits)}%`;
}

/** USD/KRW 등 환율 표시용 (소수 허용) */
export function formatKrwPerUsd(usdKrw: number): string {
  if (!Number.isFinite(usdKrw) || usdKrw <= 0) return "—";
  const n = new Intl.NumberFormat("ko-KR", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(usdKrw);
  return `₩${n}`;
}

export function formatSignedCurrency(
  value: number,
  currency: Currency,
): string {
  const abs = formatCurrency(Math.abs(value), currency);
  if (value > 0) return `+${abs}`;
  if (value < 0) return `−${abs}`;
  return formatCurrency(0, currency);
}

export function getUniformCurrency(
  assets: PortfolioAsset[],
): Currency | null {
  if (assets.length === 0) return null;
  const first = assets[0]?.currency;
  if (!first) return null;
  return assets.every((a) => a.currency === first) ? first : null;
}

export function formatAmountForTotals(
  value: number,
  uniform: Currency | null,
): { primary: string; hint?: string } {
  if (uniform) {
    return { primary: formatCurrency(value, uniform) };
  }
  return {
    primary: new Intl.NumberFormat(undefined, {
      maximumFractionDigits: 2,
    }).format(value),
    hint: "통화가 섞여 있어 합계는 입력한 숫자를 그대로 더했습니다. 시세 새로고침으로 환율을 받으면 원화 합산으로 표시됩니다.",
  };
}
