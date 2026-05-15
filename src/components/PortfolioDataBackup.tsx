"use client";

import { useRef, useState } from "react";

import { usePortfolio } from "@/context/portfolio-context";
import {
  buildPortfolioBackup,
  downloadPortfolioBackup,
  parsePortfolioBackupJson,
} from "@/lib/portfolio-backup";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function PortfolioDataBackup() {
  const { assets, valuationHistory, importPortfolioBackup } = usePortfolio();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleExport = () => {
    const backup = buildPortfolioBackup(assets, valuationHistory);
    downloadPortfolioBackup(backup);
    setMessage(
      `보냈습니다 · 자산 ${backup.assets.length}건 · 평가 추이 ${backup.valuationHistory.length}건`,
    );
  };

  const handleImportClick = () => {
    fileRef.current?.click();
  };

  const handleFile = async (file: File) => {
    setMessage(null);
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage("파일을 읽지 못했습니다.");
      return;
    }

    const parsed = parsePortfolioBackupJson(text);
    if (!parsed.ok) {
      setMessage(parsed.error);
      return;
    }

    const { assets: nextAssets, valuationHistory: nextHistory } = parsed.data;
    const ok = window.confirm(
      `가져오면 이 브라우저의 기존 데이터를 모두 덮어씁니다.\n\n` +
        `· 자산 ${nextAssets.length}건\n` +
        `· 평가액 추이 ${nextHistory.length}건\n\n` +
        `계속할까요?`,
    );
    if (!ok) {
      setMessage("가져오기를 취소했습니다.");
      return;
    }

    importPortfolioBackup(parsed.data);
    setMessage(
      `가져왔습니다 · 자산 ${nextAssets.length}건 · 평가 추이 ${nextHistory.length}건. 시세 새로고침을 한 번 실행하세요.`,
    );
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>데이터보내기 / 가져오기</CardTitle>
        <CardDescription>
          LocalStorage에 있는 자산·평가 추이를 JSON 파일로 저장하거나 복원합니다.
          로컬에서 입력한 뒤 Vercel 등 다른 환경으로 옮길 때 사용하세요.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="default" onClick={handleExport}>
            JSON보내기
          </Button>
          <Button type="button" variant="outline" onClick={handleImportClick}>
            JSON 가져오기
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
        </div>
        {message ? (
          <p className="text-sm text-muted-foreground" role="status">
            {message}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
