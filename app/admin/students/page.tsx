import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsTable } from "./students-table";
import { StudentsSkeleton } from "./students-skeleton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Студенты · Консоль" };

export default async function StudentsPage() {
  return (
    <Suspense fallback={<StudentsSkeleton />}>
      <StudentsTable />
    </Suspense>
  );
}
