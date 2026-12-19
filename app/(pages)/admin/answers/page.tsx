import type { Metadata } from "next";
import { Suspense } from "react";
import { AnswersContent } from "@/components/answers/answers-content";

export const metadata: Metadata = { title: "Ответы" };

export default function AnswersPage() {
  return (
    <>
      <h1 className="sr-only">Ответы студентов</h1>
      <Suspense>
        <AnswersContent />
      </Suspense>
    </>
  );
}
