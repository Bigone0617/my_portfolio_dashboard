"use client";

import { usePortfolio } from "@/context/portfolio-context";
import { formatKrwPerUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

export function FxRatesStrip({ className }: { className?: string }) {
  const { fxKrw } = usePortfolio();

  const bits: string[] = [];
  if (fxKrw?.usdKrw != null) bits.push(`USD ${formatKrwPerUsd(fxKrw.usdKrw)}`);
  if (fxKrw?.eurKrw != null) bits.push(`EUR ${formatKrwPerUsd(fxKrw.eurKrw)}`);
  if (fxKrw?.jpyKrw != null) bits.push(`JPY ${formatKrwPerUsd(fxKrw.jpyKrw)}`);

  return (
    <div
      className={cn(
        "flex max-w-full flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground",
        className,
      )}
      title="Frankfurter·ExchangeRate-API 무료 호스트를 먼저 쓰고, 부족하면 Yahoo로 채웁니다. 시세 새로고침 시 갱신."
    >
      <span className="shrink-0 font-medium text-foreground/85">환율</span>
      {bits.length > 0 ? (
        <span className="tabular-nums">{bits.join(" · ")}</span>
      ) : (
        <span className="leading-snug">
          시세 새로고침 후 표시 (1단위당 원)
        </span>
      )}
    </div>
  );
}
