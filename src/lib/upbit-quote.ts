import type { Currency } from "@/types/portfolio";

const UPBIT_TICKER = "https://api.upbit.com/v1/ticker";

/**
 * 업비트 `markets` 쿼리 값 (예: `KRW-BTC`, `USDT-XRP`).
 * @see https://docs.upbit.com/reference/list-tickers
 */
export function tickerToUpbitMarket(
  ticker: string,
  currency: Currency,
): string | null {
  const raw = ticker.trim().toUpperCase().replace(/\s+/g, "");
  if (!raw) return null;

  if (/^(KRW|USDT|BTC)-[A-Z0-9]{2,30}$/.test(raw)) {
    return raw;
  }

  if (currency === "KRW") {
    const merged = raw.match(/^([A-Z0-9]{2,30})KRW$/);
    const base = merged?.[1] ?? raw.replace(/KRW$/i, "").replace(/USDT$/i, "").replace(/USD$/i, "");
    if (base && /^[A-Z0-9]{2,30}$/.test(base)) {
      return `KRW-${base}`;
    }
  }

  if (currency === "USD") {
    const merged = raw.match(/^([A-Z0-9]{2,30})USD$/);
    const base =
      merged?.[1] ?? raw.replace(/USDT$/i, "").replace(/USD$/i, "");
    if (base && /^[A-Z0-9]{2,30}$/.test(base)) {
      return `USDT-${base}`;
    }
  }

  return null;
}

export async function fetchUpbitTickerPrice(market: string): Promise<number | null> {
  const url = `${UPBIT_TICKER}?markets=${encodeURIComponent(market)}`;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || data.length === 0) return null;
    const row = data[0] as { trade_price?: number };
    const tp = row.trade_price;
    if (typeof tp === "number" && Number.isFinite(tp) && tp > 0) return tp;
    return null;
  } catch {
    return null;
  }
}
