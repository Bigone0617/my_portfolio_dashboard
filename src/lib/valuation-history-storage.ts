export type ValuationSnapshot = {
  /** ISO 8601 */
  at: string;
  /** 원화 환산 총 평가액 */
  totalKrw: number;
};

export const VALUATION_HISTORY_KEY = "portfolio-dashboard:valuation-history:v1";

/** 30초 간격 기준 약 24시간 */
const MAX_SNAPSHOTS = 2880;

function parseHistory(json: string | null): ValuationSnapshot[] {
  if (!json) return [];
  try {
    const data = JSON.parse(json) as unknown;
    if (!Array.isArray(data)) return [];
    return data.filter(
      (row): row is ValuationSnapshot =>
        !!row &&
        typeof row === "object" &&
        typeof (row as ValuationSnapshot).at === "string" &&
        typeof (row as ValuationSnapshot).totalKrw === "number" &&
        Number.isFinite((row as ValuationSnapshot).totalKrw),
    );
  } catch {
    return [];
  }
}

export function readValuationHistory(): ValuationSnapshot[] {
  if (typeof window === "undefined") return [];
  return parseHistory(window.localStorage.getItem(VALUATION_HISTORY_KEY));
}

export function appendValuationSnapshot(
  snapshot: ValuationSnapshot,
): ValuationSnapshot[] {
  if (typeof window === "undefined") return [];
  const prev = readValuationHistory();
  const next = [...prev, snapshot];
  const trimmed =
    next.length > MAX_SNAPSHOTS
      ? next.slice(next.length - MAX_SNAPSHOTS)
      : next;
  window.localStorage.setItem(VALUATION_HISTORY_KEY, JSON.stringify(trimmed));
  return trimmed;
}

export function clearValuationHistory(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(VALUATION_HISTORY_KEY);
}

export function writeValuationHistory(history: ValuationSnapshot[]): void {
  if (typeof window === "undefined") return;
  const trimmed =
    history.length > MAX_SNAPSHOTS
      ? history.slice(history.length - MAX_SNAPSHOTS)
      : history;
  window.localStorage.setItem(VALUATION_HISTORY_KEY, JSON.stringify(trimmed));
}
