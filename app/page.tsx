import { Suspense } from "react";
import { RouteError } from "@/components/layout/route-error";
import { StudentHome } from "@/components/students/student-home";
import { StudentProfileSkeleton } from "@/components/students/student-profile/student-profile-skeleton";
import { getTranslator } from "@/i18n/server";
import { getSession } from "@/lib/session";
import { getOwnStudent } from "@/lib/students";
import { redirect } from "next/navigation";
import { AdminHome } from "./admin-home";
import { getExamStatus } from "@/lib/exam-status";
import { ExamAvailability } from "@/components/students/student-profile/exam-availability";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default async function Home({ searchParams }: Props) {
  const { t } = await getTranslator();

  return (
    <Suspense
      fallback={
        <StudentProfileSkeleton admin={false} label={t("profile.loading")} />
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}

async function HomeContent({ searchParams }: Props) {
  const { error } = await searchParams;
  const session = await getSession();
  if (!session) redirect("/login");

  const { t } = await getTranslator();

  if (session.isAdmin) {
    return (
      <>
        <RouteError code={error} />
        <AdminHome />
      </>
    );
  }

  return (
    <>
      <RouteError code={error} />
      <Suspense
        fallback={
          <StudentProfileSkeleton admin={false} label={t("profile.loading")} />
        }
      >
        <Profile
          uid={session.uid}
          email={session.email}
          name={session.name}
          picture={session.picture}
        />
      </Suspense>
    </>
  );
}

/** Личный кабинет: свои данные, только просмотр, без функций администратора. */
async function Profile({
  uid,
  email,
  name,
  picture,
}: {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
}) {
  const [student, status] = await Promise.all([getOwnStudent(uid, email, name), getExamStatus()]);

  return (
    <ExamAvailability initial={status} assignedName={student.examName}>
    <StudentHome
      student={{ ...student, photo: picture ?? student.photo }}
    />
    </ExamAvailability>
  );
}
