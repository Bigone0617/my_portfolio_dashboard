import type { PortfolioAsset } from "@/types/portfolio";

export const PORTFOLIO_STORAGE_KEY = "portfolio-dashboard:v1";

/** 교체 가능한 저장소. 이후 Supabase 등으로 동일 인터페이스를 구현해 갈아끼울 수 있습니다. */
export type PortfolioDataSource = {
  getAssets(): PortfolioAsset[];
  saveAssets(assets: PortfolioAsset[]): void;
};

function isPortfolioAsset(value: unknown): value is PortfolioAsset {
  if (!value || typeof value !== "object") return false;
  const o = value as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.name === "string" &&
    typeof o.ticker === "string" &&
    typeof o.assetType === "string" &&
    typeof o.country === "string" &&
    typeof o.quantity === "number" &&
    typeof o.averagePrice === "number" &&
    typeof o.currentPrice === "number" &&
    typeof o.currency === "string" &&
    typeof o.createdAt === "string" &&
    typeof o.updatedAt === "string"
  );
}

function parseStored(json: string | null): PortfolioAsset[] {
  if (!json) return [];
  try {
    const data = JSON.parse(json) as unknown;
    if (!Array.isArray(data)) return [];
    return data.filter(isPortfolioAsset);
  } catch {
    return [];
  }
}

export function createLocalStoragePortfolioSource(
  key: string = PORTFOLIO_STORAGE_KEY,
): PortfolioDataSource {
  return {
    getAssets() {
      if (typeof window === "undefined") return [];
      return parseStored(window.localStorage.getItem(key));
    },
    saveAssets(assets) {
      if (typeof window === "undefined") return;
      window.localStorage.setItem(key, JSON.stringify(assets));
    },
  };
}
