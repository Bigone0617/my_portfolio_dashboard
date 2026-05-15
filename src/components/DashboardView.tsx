"use client";

import Link from "next/link";

import { usePortfolio } from "@/context/portfolio-context";
import { EvaluationHistoryChart } from "@/components/EvaluationHistoryChart";
import { EmptyState } from "@/components/EmptyState";
import { PortfolioCharts } from "@/components/PortfolioCharts";
import { RiskAlerts } from "@/components/RiskAlerts";
import { QuoteRefreshControls } from "@/components/QuoteRefreshControls";
import { SegmentSummaryCards } from "@/components/SegmentSummaryCards";
import { SummaryCards } from "@/components/SummaryCards";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function DashboardView() {
  const { ready, assets, computation, updateAsset, fxKrw } = usePortfolio();

  if (!ready) {
    return (
      <div className="flex flex-1 items-center justify-center py-24 text-sm text-muted-foreground">
        포트폴리오 불러오는 중…
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            대시보드
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            투입 금액, 평가액, 비중을 한눈에 봅니다. 시세 새로고침으로 현재가와
            환율이 갱신되며, 나머지 데이터는 LocalStorage에 저장됩니다.
          </p>
        </div>
        <Button nativeButton={false} render={<Link href="/assets" />}>
          자산 관리
        </Button>
      </div>

      <SummaryCards summary={computation.summary} assets={assets} />

      <SegmentSummaryCards assetsWithMetrics={computation.assetsWithMetrics} />

      <QuoteRefreshControls
        assets={assets}
        updateAsset={updateAsset}
        compact
      />

      {assets.length > 0 ? <EvaluationHistoryChart /> : null}

      {assets.length === 0 ? <EmptyState /> : null}

      <PortfolioCharts assetsWithMetrics={computation.assetsWithMetrics} />

      <RiskAlerts computation={computation} fxKrw={fxKrw} />

      {assets.length > 0 ? (
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>바로가기</CardTitle>
              <CardDescription>
                보유 종목 수정·정렬·메모는 자산 페이지에서 할 수 있습니다.
              </CardDescription>
            </div>
            <Button
              nativeButton={false}
              variant="outline"
              render={<Link href="/assets" />}
            >
              자산 표 열기
            </Button>
          </CardHeader>
          <CardContent />
        </Card>
      ) : null}
    </div>
  );
}
