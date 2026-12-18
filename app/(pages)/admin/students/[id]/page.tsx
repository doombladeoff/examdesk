import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StudentProfile } from "@/components/students/student-profile";
import { StudentProfileSkeleton } from "@/components/students/student-profile/student-profile-skeleton";
import { requireAdmin } from "@/lib/auth";
import { getStudent } from "@/lib/students";
import { getUserPhoto } from "@/lib/user-photo";

export const metadata: Metadata = { title: "Студент" };

type Props = {
  params: Promise<{ id: string }>;
};

export default function StudentPage({ params }: Props) {
  return (
    <Suspense fallback={<StudentProfileSkeleton />}>
      <Student params={params} />
    </Suspense>
  );
}

async function Student({ params }: Props) {
  await requireAdmin();
  const { id } = await params;
  const [student, photo] = await Promise.all([
    getStudent(id),
    getUserPhoto(id),
  ]);
  if (!student) notFound();

  return <StudentProfile student={student} photo={photo} />;
}
