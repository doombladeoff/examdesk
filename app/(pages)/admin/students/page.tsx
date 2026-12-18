import type { Metadata } from "next";
import { Suspense } from "react";
import { StudentsSkeleton } from "@/components/students/students-skeleton";
import { StudentsTable } from "@/components/students/students-table";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Студенты" };

export default function StudentsPage() {
  return (
    <>
      {/* Заголовок статичен и уходит сразу; список приходит потоком */}
      <PageHeader
        title="Студенты"
        description="Кто входил в систему и какой билет назначен."
      />
      <Suspense fallback={<StudentsSkeleton />}>
        <StudentsTable />
      </Suspense>
    </>
  );
}
