import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StudentProfile } from "@/components/students/student-profile";
import { StudentProfileSkeleton } from "@/components/students/student-profile/student-profile-skeleton";
import { requireAdmin } from "@/lib/auth";
import { getStudent } from "@/lib/students";
import { getUserAuthInfo } from "@/lib/user-auth";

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
  const { id } = await params;

  // Проверка прав и чтение документа идут параллельно
  const [, student] = await Promise.all([requireAdmin(), getStudent(id)]);
  if (!student) notFound();

  // Фото и дата первого входа сохраняются в документе при входе.
  // В Firebase Auth идём только за тем, чего там ещё нет (старые записи).
  const auth =
    student.photo && student.createdAt ? null : await getUserAuthInfo(id);

  return (
    <StudentProfile
      student={{
        ...student,
        photo: student.photo ?? auth?.photo ?? null,
        createdAt: student.createdAt ?? auth?.createdAt ?? null,
      }}
    />
  );
}
