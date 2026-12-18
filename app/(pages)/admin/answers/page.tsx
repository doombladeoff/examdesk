import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { Suspense } from "react";
import { AnswersContent } from "@/components/answers/answers-content";

export const metadata: Metadata = { title: "Ответы" };

export default function AnswersPage() {
  return (
    <>
      <PageHeader
        title="Ответы"
        description="Загрузите таблицу .xlsx: билеты будут назначены студентам по email."
      />
      <Suspense>
        <AnswersContent />
      </Suspense>
    </>
  );
}
