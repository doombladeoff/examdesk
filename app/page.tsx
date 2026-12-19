import { Suspense } from "react";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { LogoMark } from "@/components/ui/logo-mark";
import { RouteError } from "@/components/layout/route-error";
import { StudentProfile } from "@/components/students/student-profile";
import { StudentProfileSkeleton } from "@/components/students/student-profile/student-profile-skeleton";
import { getSession } from "@/lib/session";
import { getOwnStudent } from "@/lib/students";
import styles from "./home.module.css";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default function Home({ searchParams }: Props) {
  return (
    <Suspense fallback={<StudentProfileSkeleton admin={false} />}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}

async function HomeContent({ searchParams }: Props) {
  const { error } = await searchParams;
  const session = await getSession();

  if (!session) {
    return (
      <div className={styles.signin}>
        <LogoMark size="lg" />
        <p className={styles.message}>
          Войдите, чтобы получить доступ к личному кабинету.
        </p>
        <GoogleAuthButton next="/" />
      </div>
    );
  }

  return (
    <>
      <RouteError code={error} />
      <Suspense fallback={<StudentProfileSkeleton admin={false} />}>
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
  const student = await getOwnStudent(uid, email, name);

  return (
    <StudentProfile
      student={{ ...student, photo: picture ?? student.photo }}
      mode="student"
    />
  );
}
