import { NextResponse } from "next/server";

import { assetToFinnhubSymbol } from "@/lib/quote-symbols";
import { fetchUpbitTickerPrice, tickerToUpbitMarket } from "@/lib/upbit-quote";
import { fetchFxKrwSnapshotWithFallback } from "@/lib/fx-krw-fetch";
import {
  fetchYahooLastPrice,
  isKoreanListedSymbol,
  shouldTryYahooEquityFallback,
} from "@/lib/yahoo-chart-quote";
import type { AssetType, Currency } from "@/types/portfolio";

type BodyAsset = {
  id: string;
  ticker: string;
  assetType: AssetType;
  currency: Currency;
  country: string;
  krListing?: "KS" | "KQ";
};

const FINNHUB = "https://finnhub.io/api/v1/quote";

function readPrice(data: { c?: number; pc?: number }): number | null {
  const c = typeof data.c === "number" ? data.c : NaN;
  const pc = typeof data.pc === "number" ? data.pc : NaN;
  if (Number.isFinite(c) && c > 0) return c;
  if (Number.isFinite(pc) && pc > 0) return pc;
  return null;
}

async function fetchFinnhubQuote(
  symbol: string,
  token: string,
): Promise<{ price: number | null; error?: string; httpStatus?: number }> {
  const url = `${FINNHUB}?symbol=${encodeURIComponent(symbol)}&token=${token}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    return { price: null, error: `HTTP ${res.status}`, httpStatus: res.status };
  }
  const data = (await res.json()) as {
    c?: number;
    pc?: number;
    error?: string;
  };
  if (data.error) {
    return { price: null, error: data.error };
  }
  const price = readPrice(data);
  if (price === null) {
    return { price: null, error: "시세 없음(장 마감·심볼 오류 등)" };
  }
  return { price };
}

async function resolveCryptoUpbit(a: BodyAsset): Promise<{
  price: number | null;
  symbolLabel: string;
  error?: string;
}> {
  const market = tickerToUpbitMarket(a.ticker, a.currency);
  if (!market) {
    return {
      price: null,
      symbolLabel: a.ticker,
      error:
        "업비트 마켓으로 변환할 수 없습니다. KRW면 BTC·XRPKRW·KRW-XRP 등, USD면 USDT-BTC 형식을 사용하세요.",
    };
  }
  const p = await fetchUpbitTickerPrice(market);
  if (p != null) {
    return { price: p, symbolLabel: `Upbit:${market}` };
  }
  return {
    price: null,
    symbolLabel: `Upbit:${market}`,
    error: "업비트에서 시세를 찾지 못했습니다. 마켓·코인 코드를 확인하세요.",
  };
}

function assetNeedsFinnhubKey(a: BodyAsset): boolean {
  if (
    a.assetType === "crypto" ||
    a.assetType === "cash" ||
    a.assetType === "other"
  ) {
    return false;
  }
  const sym = assetToFinnhubSymbol({
    ticker: a.ticker,
    assetType: a.assetType,
    currency: a.currency,
    country: a.country,
    krListing: a.krListing,
  });
  if (!sym) return false;
  return !isKoreanListedSymbol(sym);
}

async function resolveEquity(
  finnhubSymbol: string,
  token: string | undefined,
): Promise<{ price: number | null; symbolLabel: string; error?: string }> {
  if (isKoreanListedSymbol(finnhubSymbol)) {
    const y = await fetchYahooLastPrice(finnhubSymbol);
    console.log("y", y, finnhubSymbol);
    if (y != null) {
      return { price: y, symbolLabel: `${finnhubSymbol} (Yahoo)` };
    }
    if (token) {
      const fh = await fetchFinnhubQuote(finnhubSymbol, token);
      if (fh.price != null) {
        return { price: fh.price, symbolLabel: finnhubSymbol };
      }
      return {
        price: null,
        symbolLabel: finnhubSymbol,
        error:
          "국내 시세를 Yahoo·Finnhub 모두에서 가져오지 못했습니다. 티커·코스피/코스닥(.KS/.KQ)과 장 시간을 확인하세요.",
      };
    }
    return {
      price: null,
      symbolLabel: finnhubSymbol,
      error:
        "Yahoo에서 국내 시세를 가져오지 못했습니다. 심볼을 확인하거나 잠시 후 다시 시도하세요.",
    };
  }

  if (!token) {
    return {
      price: null,
      symbolLabel: finnhubSymbol,
      error: "해외·일부 ETF 시세에 FINNHUB_API_KEY가 필요합니다.",
    };
  }

  const fh = await fetchFinnhubQuote(finnhubSymbol, token);
  if (fh.price != null) {
    return { price: fh.price, symbolLabel: finnhubSymbol };
  }

  if (shouldTryYahooEquityFallback(finnhubSymbol)) {
    const y2 = await fetchYahooLastPrice(finnhubSymbol);
    if (y2 != null) {
      const hint =
        fh.httpStatus != null ? `Finnhub ${fh.httpStatus}` : "Finnhub 미응답";
      return {
        price: y2,
        symbolLabel: `${finnhubSymbol} (Yahoo, ${hint})`,
      };
    }
  }

  return {
    price: null,
    symbolLabel: finnhubSymbol,
    error: fh.error ?? "조회 실패",
  };
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "JSON 본문이 필요합니다." },
      { status: 400 },
    );
  }

  const assets = (body as { assets?: BodyAsset[] }).assets;
  if (!Array.isArray(assets) || assets.length === 0) {
    return NextResponse.json(
      { ok: false, error: "assets 배열이 필요합니다." },
      { status: 400 },
    );
  }

  const capped = assets.slice(0, 40);

  const needsFinnhub = capped.some((x) => assetNeedsFinnhubKey(x));

  const token = process.env.FINNHUB_API_KEY?.trim();
  if (needsFinnhub && !token) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "해외 주식·ETF 조회에 FINNHUB_API_KEY가 필요합니다. 국내(.KS/.KQ)와 암호화폐만 있으면 키 없이도 됩니다.",
        results: [] as const,
      },
      { status: 503 },
    );
  }

  const results: {
    id: string;
    price?: number;
    symbol?: string;
    skipped?: boolean;
    error?: string;
  }[] = [];

  for (let i = 0; i < capped.length; i++) {
    const a = capped[i]!;

    if (a.assetType === "cash" || a.assetType === "other") {
      results.push({
        id: a.id,
        skipped: true,
        error: "이 유형은 시세 API를 쓰지 않습니다.",
      });
    } else if (a.assetType === "crypto") {
      const out = await resolveCryptoUpbit(a);
      if (out.price != null) {
        results.push({ id: a.id, price: out.price, symbol: out.symbolLabel });
      } else {
        results.push({
          id: a.id,
          symbol: out.symbolLabel,
          error: out.error ?? "조회 실패",
        });
      }
    } else {
      const finnhubSymbol = assetToFinnhubSymbol({
        ticker: a.ticker,
        assetType: a.assetType,
        currency: a.currency,
        country: a.country,
        krListing: a.krListing,
      });

      if (!finnhubSymbol) {
        results.push({
          id: a.id,
          skipped: true,
          error: "시세 심볼을 만들 수 없습니다.",
        });
      } else {
        const out = await resolveEquity(finnhubSymbol, token);
        if (out.price != null) {
          results.push({ id: a.id, price: out.price, symbol: out.symbolLabel });
        } else {
          results.push({
            id: a.id,
            symbol: out.symbolLabel,
            error: out.error ?? "조회 실패",
          });
        }
      }
    }

    if (i < capped.length - 1) {
      let delayMs = 1100;
      if (a.assetType === "crypto") {
        delayMs = 350;
      } else if (a.assetType !== "cash" && a.assetType !== "other") {
        const s = assetToFinnhubSymbol({
          ticker: a.ticker,
          assetType: a.assetType,
          currency: a.currency,
          country: a.country,
          krListing: a.krListing,
        });
        if (s && isKoreanListedSymbol(s)) delayMs = 550;
      }
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  const fx = await fetchFxKrwSnapshotWithFallback();
  return NextResponse.json({ ok: true, results, fx });
}
