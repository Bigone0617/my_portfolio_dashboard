import type { PortfolioAsset } from "@/types/portfolio";
import type { ValuationSnapshot } from "@/lib/valuation-history-storage";

export const BACKUP_FORMAT = "portfolio-dashboard-backup";
export const BACKUP_VERSION = 1;

export type PortfolioBackup = {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  assets: PortfolioAsset[];
  valuationHistory: ValuationSnapshot[];
};

const ASSET_TYPES = new Set([
  "stock_kr",
  "stock_us",
  "etf",
  "crypto",
  "cash",
  "other",
]);

const CURRENCIES = new Set(["KRW", "USD", "JPY", "EUR"]);

function isPortfolioAsset(value: unknown): value is PortfolioAsset {
  if (!value || typeof value !== "object") return false;
  const o = value as Record<string, unknown>;
  if (
    typeof o.id !== "string" ||
    typeof o.name !== "string" ||
    typeof o.ticker !== "string" ||
    !ASSET_TYPES.has(o.assetType as PortfolioAsset["assetType"]) ||
    typeof o.country !== "string" ||
    typeof o.quantity !== "number" ||
    !Number.isFinite(o.quantity) ||
    typeof o.averagePrice !== "number" ||
    !Number.isFinite(o.averagePrice) ||
    typeof o.currentPrice !== "number" ||
    !Number.isFinite(o.currentPrice) ||
    !CURRENCIES.has(o.currency as PortfolioAsset["currency"]) ||
    typeof o.createdAt !== "string" ||
    typeof o.updatedAt !== "string"
  ) {
    return false;
  }
  if (o.sector !== undefined && typeof o.sector !== "string") return false;
  if (o.memo !== undefined && typeof o.memo !== "string") return false;
  if (
    o.krListing !== undefined &&
    o.krListing !== "KS" &&
    o.krListing !== "KQ"
  ) {
    return false;
  }
  return true;
}

function isValuationSnapshot(value: unknown): value is ValuationSnapshot {
  if (!value || typeof value !== "object") return false;
  const o = value as ValuationSnapshot;
  return (
    typeof o.at === "string" &&
    typeof o.totalKrw === "number" &&
    Number.isFinite(o.totalKrw)
  );
}

export function buildPortfolioBackup(
  assets: PortfolioAsset[],
  valuationHistory: ValuationSnapshot[],
): PortfolioBackup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    assets,
    valuationHistory,
  };
}

export type ParseBackupResult =
  | { ok: true; data: PortfolioBackup }
  | { ok: false; error: string };

export function parsePortfolioBackupJson(json: string): ParseBackupResult {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: "JSON 형식이 아닙니다." };
  }

  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "백업 객체를 찾을 수 없습니다." };
  }

  const o = raw as Record<string, unknown>;

  if (o.format !== BACKUP_FORMAT) {
    return {
      ok: false,
      error: "이 앱용 백업 파일이 아닙니다. (format 불일치)",
    };
  }

  if (o.version !== BACKUP_VERSION) {
    return {
      ok: false,
      error: `지원하지 않는 백업 버전입니다. (version ${String(o.version)})`,
    };
  }

  if (!Array.isArray(o.assets)) {
    return { ok: false, error: "assets 배열이 없습니다." };
  }

  const assets = o.assets.filter(isPortfolioAsset);
  if (assets.length !== o.assets.length) {
    return {
      ok: false,
      error: `자산 ${o.assets.length}건 중 ${assets.length}건만 유효합니다. 파일을 확인하세요.`,
    };
  }

  let valuationHistory: ValuationSnapshot[] = [];
  if (o.valuationHistory !== undefined) {
    if (!Array.isArray(o.valuationHistory)) {
      return { ok: false, error: "valuationHistory가 배열이 아닙니다." };
    }
    valuationHistory = o.valuationHistory.filter(isValuationSnapshot);
    if (valuationHistory.length !== o.valuationHistory.length) {
      return {
        ok: false,
        error: "평가액 추이 기록 중 일부가 형식에 맞지 않습니다.",
      };
    }
  }

  const exportedAt =
    typeof o.exportedAt === "string" ? o.exportedAt : new Date().toISOString();

  return {
    ok: true,
    data: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt,
      assets,
      valuationHistory,
    },
  };
}

export function downloadPortfolioBackup(backup: PortfolioBackup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = backup.exportedAt.slice(0, 10);
  a.href = url;
  a.download = `portfolio-backup-${stamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
