import { Suspense } from "react";
import { RouteError } from "@/components/layout/route-error";
import { StudentExamList } from "@/components/exams/student-exam-list";
import { StudentHomeSkeleton } from "@/components/students/student-home-skeleton";
import { getTranslator } from "@/i18n/server";
import { getSession } from "@/lib/session";
import { getOwnStudent } from "@/lib/students";
import { redirect } from "next/navigation";
import { AdminHome } from "./admin-home";
import { listStudentExams } from "@/lib/exams";

type Props = {
    searchParams: Promise<{ error?: string }>;
};

export default async function Home({ searchParams }: Props) {
    const { t } = await getTranslator();

    return (
        <Suspense
            fallback={
                <StudentHomeSkeleton label={t("profile.loading")} />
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
                    <StudentHomeSkeleton label={t("profile.loading")} />
                }
            >
                <Profile
                    uid={session.uid}
                    email={session.email}
                    name={session.name}
                    picture={session.picture}
                    emailVerified={session.emailVerified}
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
    emailVerified,
}: {
    uid: string;
    email?: string;
    name?: string;
    picture?: string;
    emailVerified: boolean;
}) {
    const [student, exams] = await Promise.all([
        getOwnStudent(uid, email, name),
        listStudentExams(emailVerified ? email ?? "" : ""),
    ]);
    return <StudentExamList student={{ ...student, photo: picture ?? student.photo }} exams={exams} />;
}
