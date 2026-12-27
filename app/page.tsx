import { redirect } from "next/navigation";
import { Suspense } from "react";
import { StudentExamList } from "@/components/exams/student/student-exam-list";
import { AdminHome } from "@/components/home/admin-home";
import { RouteError } from "@/components/layout/route-error";
import { PageSkeleton } from "@/components/ui/feedback/skeleton/page-skeleton";
import { listStudentExams } from "@/lib/exams/exams";
import { getSession, verifiedEmail } from "@/lib/auth/session";
import { findStudentInGroups } from "@/lib/groups/groups";
import { getOwnStudent } from "@/lib/students/students";
import { studentGroups } from "@/utils/students/student-groups";

type Props = {
    searchParams: Promise<{ error?: string; page?: string }>;
};

export default function Home({ searchParams }: Props) {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <HomeContent searchParams={searchParams} />
        </Suspense>
    );
}

async function HomeContent({ searchParams }: Props) {
    const { error, page } = await searchParams;
    const session = await getSession();
    if (!session) redirect("/login");

    return (
        <>
            <RouteError code={error} />
            {session.isAdmin ? <AdminHome page={Number(page)} /> : <StudentCabinet session={session} />}
        </>
    );
}

/** Личный кабинет: свои данные, только просмотр, без функций администратора. */
async function StudentCabinet({ session }: { session: NonNullable<Awaited<ReturnType<typeof getSession>>> }) {
    const email = verifiedEmail(session);
    const [student, exams, listed] = await Promise.all([
        getOwnStudent(session.uid, session.email, session.name),
        listStudentExams(email),
        findStudentInGroups(email),
    ]);
    // В аккаунте часто псевдоним: имя из списков преподавателя точнее
    const name = listed.name || exams.find(exam => exam.student.name)?.student.name || student.name;
    return (
        <StudentExamList
            student={{ ...student, name, photo: session.picture ?? student.photo }}
            groups={studentGroups(student.group || listed.group, exams)}
            exams={exams}
        />
    );
}
