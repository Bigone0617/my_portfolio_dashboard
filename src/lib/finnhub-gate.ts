/** Finnhub 무료 플랜(분당 60회)용 — 호출 간 최소 간격 */
const FINNHUB_MIN_MS = 1100;

/** 병렬 요청이 있어도 Finnhub 호출만 순차·간격 유지 */
export class FinnhubGate {
  private chain: Promise<unknown> = Promise.resolve();
  private lastAt = 0;

  run<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.chain.then(async () => {
      const wait = Math.max(0, FINNHUB_MIN_MS - (Date.now() - this.lastAt));
      if (wait > 0) {
        await new Promise((r) => setTimeout(r, wait));
      }
      this.lastAt = Date.now();
      return fn();
    });
    this.chain = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }
}
