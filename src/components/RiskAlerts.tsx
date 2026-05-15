"use client";

import { AlertTriangleIcon } from "lucide-react";

import { computeRiskAlerts } from "@/lib/risk-alerts";
import type { FxKrwSnapshot } from "@/lib/portfolio-krw-fx";
import type { PortfolioComputation } from "@/types/portfolio";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function RiskAlerts({
  computation,
  fxKrw,
}: {
  computation: PortfolioComputation;
  fxKrw: FxKrwSnapshot | null;
}) {
  const alerts = computeRiskAlerts(computation, fxKrw);

  return (
    <Card className="border-amber-500/25 bg-amber-500/5">
      <CardHeader>
        <div className="flex items-start gap-2">
          <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <CardTitle className="text-base">리스크 알림</CardTitle>
            <CardDescription>
              집중도·낙폭 등을 숫자 기준으로 알려줍니다. 투자 권유나 매매
              추천이 아닙니다.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            현재 기준을 넘는 알림이 없습니다.
          </p>
        ) : (
          <ul className="space-y-2 text-sm">
            {alerts.map((a) => (
              <li
                key={a.id}
                className="rounded-lg border border-amber-500/20 bg-background/60 px-3 py-2"
              >
                {a.message}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
