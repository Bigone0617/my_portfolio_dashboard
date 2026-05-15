/**
 * Yahoo Finance 비공식 chart API (서버 전용).
 * 국내 .KS/.KQ는 Finnhub 무료 플랜 403이 잦아 Yahoo를 우선 사용합니다.
 */
const YAHOO_CHART =
  "https://query1.finance.yahoo.com/v8/finance/chart";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export function isKoreanListedSymbol(symbol: string): boolean {
  return /\.(KS|KQ)$/i.test(symbol.trim());
}

export async function fetchYahooLastPrice(symbol: string): Promise<number | null> {
  const url = `${YAHOO_CHART}/${encodeURIComponent(symbol)}?interval=1d&range=1mo`;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: {
        "User-Agent": UA,
        Accept: "application/json",
        Referer: "https://finance.yahoo.com/",
      },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      chart?: {
        error?: { description?: string };
        result?: Array<{
          meta?: {
            regularMarketPrice?: number;
            chartPreviousClose?: number;
            previousClose?: number;
          };
          indicators?: { quote?: Array<{ close?: (number | null)[] }> };
        }>;
      };
    };

    if (json?.chart?.error) return null;

    const result = json?.chart?.result?.[0];
    if (!result) return null;

    const meta = result.meta;
    const candidates = [
      meta?.regularMarketPrice,
      meta?.chartPreviousClose,
      meta?.previousClose,
    ];
    for (const p of candidates) {
      if (typeof p === "number" && Number.isFinite(p) && p > 0) return p;
    }

    const closes = result.indicators?.quote?.[0]?.close;
    if (Array.isArray(closes)) {
      for (let i = closes.length - 1; i >= 0; i--) {
        const c = closes[i];
        if (typeof c === "number" && Number.isFinite(c) && c > 0) return c;
      }
    }
    return null;
  } catch {
    return null;
  }
}

/** 주식·ETF: Yahoo 폴백 시도 여부 (해외 티커 등) */
export function shouldTryYahooEquityFallback(finnhubSymbol: string): boolean {
  return (
    /\.(KS|KQ)$/i.test(finnhubSymbol) ||
    /^[A-Z][A-Z0-9.\-]{0,14}$/i.test(finnhubSymbol)
  );
}

/** Yahoo 차트 심볼 (1 단위당 KRW, API 키 없음) */
const YAHOO_FX_KRW = {
  usdKrw: "USDKRW=X",
  eurKrw: "EURKRW=X",
  jpyKrw: "JPYKRW=X",
} as const;

export type FxKrwFromYahoo = {
  usdKrw: number | null;
  eurKrw: number | null;
  jpyKrw: number | null;
};

export async function fetchFxKrwSnapshotFromYahoo(): Promise<FxKrwFromYahoo> {
  const [usdKrw, eurKrw, jpyKrw] = await Promise.all([
    fetchYahooLastPrice(YAHOO_FX_KRW.usdKrw),
    fetchYahooLastPrice(YAHOO_FX_KRW.eurKrw),
    fetchYahooLastPrice(YAHOO_FX_KRW.jpyKrw),
  ]);
  return { usdKrw, eurKrw, jpyKrw };
}
