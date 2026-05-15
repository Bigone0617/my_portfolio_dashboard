import type { Metadata } from "next";

import { DashboardView } from "@/components/DashboardView";

export const metadata: Metadata = {
  title: "대시보드",
  description: "투입·평가·손익 요약, 비중 차트, 리스크 알림을 한 화면에서 봅니다.",
};

export default function Home() {
  return <DashboardView />;
}
