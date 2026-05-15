"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { usePortfolio } from "@/context/portfolio-context";
import { formatCurrency } from "@/lib/format";
import type { ValuationSnapshot } from "@/lib/valuation-history-storage";
import { clearValuationHistory } from "@/lib/valuation-history-storage";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function formatAxisTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ko-KR", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

function formatTooltipTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
}

export function EvaluationHistoryChart() {
  const { valuationHistory, setValuationHistory } = usePortfolio();

  const chartData = useMemo(
    () =>
      valuationHistory.map((row: ValuationSnapshot) => ({
        at: row.at,
        timeLabel: formatAxisTime(row.at),
        totalKrw: row.totalKrw,
      })),
    [valuationHistory],
  );

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>총 평가액 추이</CardTitle>
          <CardDescription>
            시세 새로고침(30초 자동 갱신 포함)이 성공할 때마다 원화 총 평가액을
            저장합니다. 한 번 이상 갱신하면 그래프가 표시됩니다.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            아직 저장된 기록이 없습니다.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle>총 평가액 추이</CardTitle>
          <CardDescription>
            시세 새로고침 때마다 원화 총 평가액을 LocalStorage에 쌓아 둡니다.
            최근 {chartData.length}건 · 최대 약 24시간(30초 간격 기준).
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() => {
            if (
              typeof window !== "undefined" &&
              window.confirm("저장된 평가액 추이 기록을 모두 삭제할까요?")
            ) {
              clearValuationHistory();
              setValuationHistory([]);
            }
          }}
        >
          기록 삭제
        </Button>
      </CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/80" />
            <XAxis
              dataKey="timeLabel"
              tick={{ fontSize: 10 }}
              interval="preserveStartEnd"
              minTickGap={28}
            />
            <YAxis
              tick={{ fontSize: 11 }}
              width={56}
              tickFormatter={(v) =>
                new Intl.NumberFormat("ko-KR", {
                  notation: "compact",
                  maximumFractionDigits: 1,
                }).format(Number(v))
              }
            />
            <Tooltip
              labelFormatter={(_, payload) => {
                const at = (
                  payload?.[0] as { payload?: { at?: string } } | undefined
                )?.payload?.at;
                return at ? formatTooltipTime(at) : "";
              }}
              formatter={(value) => [
                formatCurrency(
                  typeof value === "number" ? value : Number(value),
                  "KRW",
                ),
                "총 평가액",
              ]}
            />
            <Line
              type="monotone"
              dataKey="totalKrw"
              stroke="#1AAFDB"
              strokeWidth={2}
              dot={chartData.length <= 48}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
