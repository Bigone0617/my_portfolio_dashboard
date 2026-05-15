"use client";

import { useState } from "react";

import { usePortfolio } from "@/context/portfolio-context";
import type { PortfolioAsset } from "@/types/portfolio";
import { AssetFormDialog } from "@/components/AssetForm";
import { AssetTable } from "@/components/AssetTable";
import { EmptyState } from "@/components/EmptyState";
import { PortfolioDataBackup } from "@/components/PortfolioDataBackup";
import { QuoteRefreshControls } from "@/components/QuoteRefreshControls";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function AssetsView() {
  const { ready, assets, computation, addAsset, updateAsset, deleteAsset } =
    usePortfolio();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioAsset | null>(null);

  if (!ready) {
    return (
      <div className="flex flex-1 items-center justify-center py-24 text-sm text-muted-foreground">
        포트폴리오 불러오는 중…
      </div>
    );
  }

  const rows = computation.assetsWithMetrics;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            자산
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            보유 종목을 추가·수정·삭제합니다. 변경 사항은 즉시 LocalStorage에
            반영됩니다. 시세·환율은 시세 새로고침 시 갱신됩니다.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          자산 추가
        </Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>보유 목록</CardTitle>
            <CardDescription>
              가격·수량을 바꾸면 아래 계산 열이 자동으로 갱신됩니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <QuoteRefreshControls assets={assets} updateAsset={updateAsset} />
            <AssetTable
              rows={rows}
              onEdit={(a) => {
                setEditing(a);
                setDialogOpen(true);
              }}
              onDelete={deleteAsset}
            />
          </CardContent>
        </Card>
      )}

      <PortfolioDataBackup />

      <AssetFormDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditing(null);
        }}
        editing={editing}
        onCreate={addAsset}
        onUpdate={updateAsset}
      />
    </div>
  );
}
