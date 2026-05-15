import Link from "next/link";
import { PieChartIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function EmptyState({
  title = "등록된 자산이 없습니다",
  description = "첫 보유 종목을 추가하면 대시보드에서 손익·비중·리스크 알림을 확인할 수 있습니다.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Card className="border-dashed">
      <CardHeader className="items-center text-center sm:items-start sm:text-left">
        <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-muted">
          <PieChartIcon className="size-5 text-muted-foreground" />
        </div>
        <CardTitle>{title}</CardTitle>
        <CardDescription className="max-w-md">{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap justify-center gap-2 sm:justify-start">
        <Button nativeButton={false} render={<Link href="/assets" />}>
          자산 페이지로
        </Button>
      </CardContent>
    </Card>
  );
}
