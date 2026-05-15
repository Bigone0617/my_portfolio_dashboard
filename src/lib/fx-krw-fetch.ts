import type { FxKrwSnapshot } from "@/lib/portfolio-krw-fx";
import { fetchFxKrwSnapshotFromYahoo } from "@/lib/yahoo-chart-quote";

const empty: FxKrwSnapshot = { usdKrw: null, eurKrw: null, jpyKrw: null };

/** 1 USD 기준 rates에서 KRW·EUR·JPY당 원화 환산 */
function fromUsdRates(r: Record<string, number> | undefined): FxKrwSnapshot {
  if (!r || typeof r.KRW !== "number" || !Number.isFinite(r.KRW) || r.KRW <= 0) {
    return { ...empty };
  }
  const krwPerUsd = r.KRW;
  const eurPerUsd = r.EUR;
  const jpyPerUsd = r.JPY;
  return {
    usdKrw: krwPerUsd,
    eurKrw:
      typeof eurPerUsd === "number" &&
      Number.isFinite(eurPerUsd) &&
      eurPerUsd > 0
        ? krwPerUsd / eurPerUsd
        : null,
    jpyKrw:
      typeof jpyPerUsd === "number" &&
      Number.isFinite(jpyPerUsd) &&
      jpyPerUsd > 0
        ? krwPerUsd / jpyPerUsd
        : null,
  };
}

/**
 * Frankfurter (ECB 등 중앙은행 데이터, 키 없음).
 * @see https://frankfurter.dev/
 */
export async function fetchFxKrwFromFrankfurter(): Promise<FxKrwSnapshot> {
  try {
    const url =
      "https://api.frankfurter.dev/v1/latest?from=USD&to=KRW,EUR,JPY";
    const res = await fetch(url, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return { ...empty };
    const data = (await res.json()) as {
      rates?: Record<string, number>;
    };
    return fromUsdRates(data.rates);
  } catch {
    return { ...empty };
  }
}

/**
 * ExchangeRate-API 호스팅 무료 엔드포인트 (키 없음, 상업적 이용은 문서 확인).
 * @see https://www.exchangerate-api.com/docs/free
 */
export async function fetchFxKrwFromErApi(): Promise<FxKrwSnapshot> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return { ...empty };
    const data = (await res.json()) as {
      rates?: Record<string, number>;
    };
    return fromUsdRates(data.rates);
  } catch {
    return { ...empty };
  }
}

function mergeFx(a: FxKrwSnapshot, b: FxKrwSnapshot): FxKrwSnapshot {
  return {
    usdKrw: a.usdKrw ?? b.usdKrw,
    eurKrw: a.eurKrw ?? b.eurKrw,
    jpyKrw: a.jpyKrw ?? b.jpyKrw,
  };
}

function isComplete(f: FxKrwSnapshot): boolean {
  return (
    f.usdKrw != null &&
    f.eurKrw != null &&
    f.jpyKrw != null &&
    f.usdKrw > 0 &&
    f.eurKrw > 0 &&
    f.jpyKrw > 0
  );
}

/**
 * Yahoo(비공식)는 데이터센터 IP에서 자주 막힙니다.
 * Frankfurter → open.er-api → Yahoo 순으로 채웁니다.
 */
export async function fetchFxKrwSnapshotWithFallback(): Promise<FxKrwSnapshot> {
  let out: FxKrwSnapshot = { ...empty };

  const ff = await fetchFxKrwFromFrankfurter();
  out = mergeFx(out, ff);
  if (isComplete(out)) return out;

  const er = await fetchFxKrwFromErApi();
  out = mergeFx(out, er);
  if (isComplete(out)) return out;

  const yh = await fetchFxKrwSnapshotFromYahoo();
  out = mergeFx(out, yh);
  return out;
}
