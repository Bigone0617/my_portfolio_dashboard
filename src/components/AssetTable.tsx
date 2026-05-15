"use client";

import { useMemo, useState } from "react";
import { PencilIcon, Trash2Icon } from "lucide-react";

import { usePortfolio } from "@/context/portfolio-context";
import { ASSET_TYPE_LABELS } from "@/lib/constants";
import {
  formatCurrency,
  formatPercent,
} from "@/lib/format";
import { amountInKrw } from "@/lib/portfolio-krw-fx";
import type { AssetWithMetrics } from "@/types/portfolio";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type AssetTableSort =
  | "return_desc"
  | "return_asc"
  | "eval_desc"
  | "weight_desc"
  | "asset_type";

const SORT_OPTIONS: { value: AssetTableSort; label: string }[] = [
  { value: "eval_desc", label: "평가액 높은 순" },
  { value: "weight_desc", label: "포트폴리오 비중 높은 순" },
  { value: "return_desc", label: "수익률 높은 순" },
  { value: "return_asc", label: "수익률 낮은 순" },
  { value: "asset_type", label: "자산 유형" },
];

function sortRows(
  rows: AssetWithMetrics[],
  sort: AssetTableSort,
): AssetWithMetrics[] {
  const out = [...rows];
  switch (sort) {
    case "return_desc":
      return out.sort((a, b) => {
        const ar = a.returnRate;
        const br = b.returnRate;
        if (ar === null && br === null) return 0;
        if (ar === null) return 1;
        if (br === null) return -1;
        return br - ar;
      });
    case "return_asc":
      return out.sort((a, b) => {
        const ar = a.returnRate;
        const br = b.returnRate;
        if (ar === null && br === null) return 0;
        if (ar === null) return 1;
        if (br === null) return -1;
        return ar - br;
      });
    case "eval_desc":
      return out.sort((a, b) => b.currentEvaluation - a.currentEvaluation);
    case "weight_desc":
      return out.sort((a, b) => {
        const aw = a.portfolioWeight;
        const bw = b.portfolioWeight;
        if (aw === null && bw === null) return 0;
        if (aw === null) return 1;
        if (bw === null) return -1;
        return bw - aw;
      });
    case "asset_type": {
      return out.sort((a, b) => {
        const t = a.assetType.localeCompare(b.assetType);
        if (t !== 0) return t;
        return a.name.localeCompare(b.name);
      });
    }
    default:
      return out;
  }
}

function plClass(v: number) {
  if (v > 0) return "text-emerald-600 dark:text-emerald-400";
  if (v < 0) return "text-rose-600 dark:text-rose-400";
  return "";
}

export function AssetTable({
  rows,
  onEdit,
  onDelete,
}: {
  rows: AssetWithMetrics[];
  onEdit: (asset: AssetWithMetrics) => void;
  onDelete: (id: string) => void;
}) {
  const { fxKrw } = usePortfolio();
  const [sort, setSort] = useState<AssetTableSort>("eval_desc");
  const sorted = useMemo(() => sortRows(rows, sort), [rows, sort]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-2">
          <Label htmlFor="sort-assets">정렬</Label>
          <Select
            value={sort}
            onValueChange={(v) => setSort((v ?? sort) as AssetTableSort)}
          >
            <SelectTrigger id="sort-assets" className="w-full sm:w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>이름</TableHead>
            <TableHead>티커</TableHead>
            <TableHead>유형</TableHead>
            <TableHead>국가</TableHead>
            <TableHead className="text-right">수량</TableHead>
            <TableHead className="text-right">평단</TableHead>
            <TableHead className="text-right">현재가</TableHead>
            <TableHead className="text-right">매입금액</TableHead>
            <TableHead className="text-right">평가액</TableHead>
            <TableHead className="text-right">원화 평가액</TableHead>
            <TableHead className="text-right">손익</TableHead>
            <TableHead className="text-right">원화 손익</TableHead>
            <TableHead className="text-right">수익률</TableHead>
            <TableHead className="text-right">비중</TableHead>
            <TableHead className="text-right">작업</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.length === 0 ? (
            <TableRow>
              <TableCell colSpan={15} className="text-center text-muted-foreground">
                등록된 자산이 없습니다.
              </TableCell>
            </TableRow>
          ) : (
            sorted.map((a) => {
              const krwEval = amountInKrw(
                a.currentEvaluation,
                a.currency,
                fxKrw,
              );
              const krwPnl = amountInKrw(
                a.profitLoss,
                a.currency,
                fxKrw,
              );
              return (
              <TableRow key={a.id}>
                <TableCell className="max-w-[140px] truncate font-medium">
                  {a.name}
                </TableCell>
                <TableCell className="font-mono text-xs">{a.ticker}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="font-normal">
                    {ASSET_TYPE_LABELS[a.assetType]}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {a.country}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {a.quantity}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(a.averagePrice, a.currency)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(a.currentPrice, a.currency)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(a.investedAmount, a.currency)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(a.currentEvaluation, a.currency)}
                </TableCell>
                <TableCell
                  className="text-right tabular-nums text-muted-foreground"
                  title={
                    krwEval == null
                      ? "해당 통화 환율이 없습니다. 시세 새로고침을 하세요."
                      : undefined
                  }
                >
                  {krwEval != null
                    ? formatCurrency(krwEval, "KRW")
                    : "—"}
                </TableCell>
                <TableCell
                  className={cn("text-right tabular-nums font-medium", plClass(a.profitLoss))}
                >
                  {formatCurrency(a.profitLoss, a.currency)}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right tabular-nums font-medium",
                    krwPnl == null ? "text-muted-foreground" : plClass(krwPnl),
                  )}
                  title={
                    krwPnl == null
                      ? "해당 통화 환율이 없습니다. 시세 새로고침을 하세요."
                      : undefined
                  }
                >
                  {krwPnl != null
                    ? formatCurrency(krwPnl, "KRW")
                    : "—"}
                </TableCell>
                <TableCell
                  className={cn("text-right tabular-nums", plClass(a.profitLoss))}
                >
                  {formatPercent(a.returnRate)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatPercent(a.portfolioWeight)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`${a.name} 수정`}
                      onClick={() => onEdit(a)}
                    >
                      <PencilIcon />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      aria-label={`${a.name} 삭제`}
                      onClick={() => {
                        if (
                          typeof window !== "undefined" &&
                          window.confirm(
                            `「${a.name}」을(를) 포트폴리오에서 삭제할까요?`,
                          )
                        ) {
                          onDelete(a.id);
                        }
                      }}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
