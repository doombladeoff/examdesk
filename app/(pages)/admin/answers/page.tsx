import type { Metadata } from "next";
import { AnswersUpload } from "@/components/answers/answers-upload";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Ответы" };

export default function AnswersPage() {
  return (
    <>
      <PageHeader
        title="Ответы"
        description="Загрузите таблицу .xlsx: билеты будут назначены студентам по email."
      />
      <AnswersUpload />
    </>
  );
}
