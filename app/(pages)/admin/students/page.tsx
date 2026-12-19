import type { Metadata } from "next";
import { Suspense } from "react";
import { StudentsSkeleton } from "@/components/students/students-skeleton";
import { StudentsTable } from "@/components/students/students-table";

export const metadata: Metadata = { title: "Студенты" };

export default function StudentsPage() {
  return (
    <>
      <h1 className="sr-only">Студенты</h1>
      <Suspense fallback={<StudentsSkeleton />}>
        <StudentsTable />
      </Suspense>
    </>
  );
}
