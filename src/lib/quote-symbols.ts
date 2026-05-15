import type { KrListingSuffix, PortfolioAsset } from "@/types/portfolio";

/**
 * Finnhub `quote` API용 심볼 (주식·ETF만). 암호화폐는 Upbit API를 사용합니다.
 */
export function assetToFinnhubSymbol(
  asset: Pick<
    PortfolioAsset,
    "ticker" | "assetType" | "currency" | "country" | "krListing"
  >,
): string | null {
  const raw = asset.ticker.trim().toUpperCase();
  if (!raw) return null;

  const { assetType, currency, country } = asset;

  if (assetType === "cash" || assetType === "other" || assetType === "crypto") {
    return null;
  }

  const isKrish =
    assetType === "stock_kr" ||
    (assetType === "etf" &&
      (currency === "KRW" ||
        /한국|대한|korea|^kr$/i.test(country.trim()) ||
        /kospi|kosdaq/i.test(country)));

  if (isKrish) {
    if (raw.endsWith(".KS") || raw.endsWith(".KQ")) return raw;
    const suffix: KrListingSuffix = asset.krListing === "KQ" ? "KQ" : "KS";
    const digits = raw.replace(/\D/g, "").slice(0, 6);
    if (digits.length >= 1) {
      return `${digits.padStart(6, "0")}.${suffix}`;
    }
    return `${raw}.${suffix}`;
  }

  return raw.replace(/\s+/g, "");
}
