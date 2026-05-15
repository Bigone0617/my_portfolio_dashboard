import type { Metadata } from "next";

import { AssetsView } from "@/components/AssetsView";

export const metadata: Metadata = {
  title: "자산",
  description: "보유 종목을 추가·수정·삭제하고 정렬할 수 있습니다. 가격은 수동 입력입니다.",
};

export default function AssetsPage() {
  return <AssetsView />;
}
