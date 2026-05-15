"use client";

import { useEffect, useState } from "react";

import { ASSET_TYPE_OPTIONS, CURRENCY_OPTIONS } from "@/lib/constants";
import type {
  AssetType,
  Currency,
  KrListingSuffix,
  PortfolioAsset,
} from "@/types/portfolio";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type FormState = {
  name: string;
  ticker: string;
  assetType: AssetType;
  country: string;
  sector: string;
  krListing: KrListingSuffix;
  quantity: string;
  averagePrice: string;
  currentPrice: string;
  currency: Currency;
  memo: string;
};

function tickerHasKrSuffix(ticker: string) {
  return /\.(KS|KQ)$/i.test(ticker.trim());
}

function needsKrListingForm(f: FormState): boolean {
  if (f.assetType === "stock_kr") return true;
  if (f.assetType === "etf" && f.currency === "KRW") return true;
  return false;
}

const emptyForm = (): FormState => ({
  name: "",
  ticker: "",
  assetType: "stock_us",
  country: "",
  sector: "",
  krListing: "KS",
  quantity: "0",
  averagePrice: "0",
  currentPrice: "0",
  currency: "USD",
  memo: "",
});

function toForm(asset: PortfolioAsset): FormState {
  return {
    name: asset.name,
    ticker: asset.ticker,
    assetType: asset.assetType,
    country: asset.country,
    sector: asset.sector ?? "",
    krListing: asset.krListing === "KQ" ? "KQ" : "KS",
    quantity: String(asset.quantity),
    averagePrice: String(asset.averagePrice),
    currentPrice: String(asset.currentPrice),
    currency: asset.currency,
    memo: asset.memo ?? "",
  };
}

function parseNum(s: string): number {
  const n = Number(String(s).replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : 0;
}

export function AssetFormDialog({
  open,
  onOpenChange,
  editing,
  onCreate,
  onUpdate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: PortfolioAsset | null;
  onCreate: (input: Omit<PortfolioAsset, "id" | "createdAt" | "updatedAt">) => void;
  onUpdate: (id: string, patch: Partial<PortfolioAsset>) => void;
}) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      setError(null);
      setForm(editing ? toForm(editing) : emptyForm());
    });
  }, [open, editing]);

  const mode = editing ? "edit" : "create";

  function submit() {
    setError(null);
    if (!form.name.trim()) {
      setError("자산 이름은 필수입니다.");
      return;
    }

    const quantity = parseNum(form.quantity);
    const averagePrice = parseNum(form.averagePrice);
    const currentPrice = parseNum(form.currentPrice);

    const payload: Omit<PortfolioAsset, "id" | "createdAt" | "updatedAt"> = {
      name: form.name.trim(),
      ticker: form.ticker.trim(),
      assetType: form.assetType,
      country: form.country.trim() || "—",
      sector: form.sector.trim() || undefined,
      quantity,
      averagePrice,
      currentPrice,
      currency: form.currency,
      memo: form.memo.trim() || undefined,
      krListing: needsKrListingForm(form) ? form.krListing : undefined,
    };

    if (mode === "edit" && editing) {
      onUpdate(editing.id, payload);
    } else {
      onCreate(payload);
    }
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit" ? "자산 수정" : "자산 추가"}
          </DialogTitle>
          <DialogDescription>
            이 MVP에서는 가격·수량을 직접 입력합니다. 나중에 시세 API를 붙여도
            필드 구조는 그대로 확장할 수 있습니다.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor="asset-name">이름</Label>
            <Input
              id="asset-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="예: 삼성전자"
              autoComplete="off"
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
            <div className="grid gap-2">
              <Label htmlFor="asset-ticker">티커·코드</Label>
              <Input
                id="asset-ticker"
                value={form.ticker}
                onChange={(e) =>
                  setForm((f) => ({ ...f, ticker: e.target.value }))
                }
                placeholder={
                  form.assetType === "crypto"
                    ? "BTC, XRPKRW, KRW-XRP …"
                    : form.assetType === "stock_kr"
                      ? "005930"
                      : "AAPL"
                }
                autoComplete="off"
              />
            </div>
            <div className="grid gap-2">
              <Label>자산 유형</Label>
              <Select
                value={form.assetType}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, assetType: (v ?? f.assetType) as AssetType }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSET_TYPE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {form.assetType === "crypto" ? (
            <p className="text-xs text-muted-foreground">
              시세 새로고침은{" "}
              <strong className="font-medium text-foreground">업비트</strong>{" "}
              <code className="rounded bg-muted px-0.5">v1/ticker</code> 기준
              현재가(<code className="rounded bg-muted px-0.5">trade_price</code>
              )입니다. 통화가 KRW면{" "}
              <code className="rounded bg-muted px-0.5">KRW-BTC</code>·
              <code className="rounded bg-muted px-0.5">BTC</code>·
              <code className="rounded bg-muted px-0.5">XRPKRW</code>, USD면{" "}
              <code className="rounded bg-muted px-0.5">USDT-BTC</code> 형식을
              쓰면 됩니다.
            </p>
          ) : null}

          {needsKrListingForm(form) && !tickerHasKrSuffix(form.ticker) ? (
            <div className="grid gap-2">
              <Label>시세 조회 시장 (Finnhub)</Label>
              <Select
                value={form.krListing}
                onValueChange={(v) =>
                  setForm((f) => ({
                    ...f,
                    krListing: v === "KQ" ? "KQ" : "KS",
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="KS">코스피 (.KS)</SelectItem>
                  <SelectItem value="KQ">코스닥 (.KQ)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                티커에{" "}
                <code className="rounded bg-muted px-0.5">035420.KQ</code>처럼
                직접 붙이면 이 설정은 무시됩니다.
              </p>
            </div>
          ) : null}
          {needsKrListingForm(form) && tickerHasKrSuffix(form.ticker) ? (
            <p className="text-xs text-muted-foreground">
              티커의 .KS / .KQ 접미사를 그대로 Finnhub 심볼로 사용합니다.
            </p>
          ) : null}

          <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
            <div className="grid gap-2">
              <Label htmlFor="asset-country">국가</Label>
              <Input
                id="asset-country"
                value={form.country}
                onChange={(e) =>
                  setForm((f) => ({ ...f, country: e.target.value }))
                }
                placeholder="대한민국"
              />
            </div>
            <div className="grid gap-2">
              <Label>통화</Label>
              <Select
                value={form.currency}
                onValueChange={(v) =>
                  setForm((f) => ({
                    ...f,
                    currency: (v ?? f.currency) as Currency,
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCY_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="asset-sector">섹터 (선택)</Label>
            <Input
              id="asset-sector"
              value={form.sector}
              onChange={(e) =>
                setForm((f) => ({ ...f, sector: e.target.value }))
              }
              placeholder="반도체"
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
            <div className="grid gap-2">
              <Label htmlFor="asset-qty">수량</Label>
              <Input
                id="asset-qty"
                inputMode="decimal"
                value={form.quantity}
                onChange={(e) =>
                  setForm((f) => ({ ...f, quantity: e.target.value }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="asset-avg">평균 매입가</Label>
              <Input
                id="asset-avg"
                inputMode="decimal"
                value={form.averagePrice}
                onChange={(e) =>
                  setForm((f) => ({ ...f, averagePrice: e.target.value }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="asset-cur">현재가</Label>
              <Input
                id="asset-cur"
                inputMode="decimal"
                value={form.currentPrice}
                onChange={(e) =>
                  setForm((f) => ({ ...f, currentPrice: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="asset-memo">메모 (선택)</Label>
            <Textarea
              id="asset-memo"
              value={form.memo}
              onChange={(e) =>
                setForm((f) => ({ ...f, memo: e.target.value }))
              }
              rows={3}
              placeholder="메모, 세금, 링크 등"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            취소
          </Button>
          <Button onClick={submit}>
            {mode === "edit" ? "저장" : "추가"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
