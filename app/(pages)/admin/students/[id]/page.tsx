import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ProfileSkeleton } from "@/components/profile/profile-skeleton";
import { StudentProfile } from "@/components/students/student-profile";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/guards";
import { listStudentGrades } from "@/lib/grades/grades";
import { listGroups } from "@/lib/groups/groups";
import { resolveGroup } from "@/utils/groups/groups";
import { listLogins } from "@/lib/logins/logins";
import { listExamsOfStudent } from "@/lib/students/student-exams";
import { getStudentNote } from "@/lib/students/student-notes";
import { getStudent } from "@/lib/students/students";
import { listStudentLeaveEvents } from "@/lib/tracking/leave-events";
import { getUserAuthInfo } from "@/lib/auth/user-auth";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("meta.student") };
}

type Props = {
    params: Promise<{ id: string }>;
};

export default async function StudentPage({ params }: Props) {
    const { t } = await getTranslator();

    return (
        <Suspense fallback={<ProfileSkeleton label={t("profile.loading")} />}>
            <Student params={params} />
        </Suspense>
    );
}

async function Student({ params }: Props) {
    const { id } = await params;

    // Проверка прав и чтение документа идут параллельно
    const [, student] = await Promise.all([requireAdmin(), getStudent(id)]);
    if (!student) notFound();
    if (student.isTeacher) redirect(`/admin/teachers/${encodeURIComponent(id)}`);

    // Фото и дата первого входа сохраняются в документе при входе.
    // В Firebase Auth идём только за тем, чего там ещё нет (старые записи).
    const [auth, exams, events, note, groups, grades, logins] = await Promise.all([
        student.photo && student.createdAt ? null : getUserAuthInfo(id),
        listExamsOfStudent(student.email),
        listStudentLeaveEvents(student.id),
        getStudentNote(student.id),
        listGroups(),
        listStudentGrades(student.email, { publishedOnly: false }),
        listLogins(student.id),
    ]);

    return (
        <StudentProfile
            student={{
                ...student,
                group: resolveGroup(student, groups),
                photo: student.photo ?? auth?.photo ?? null,
                createdAt: student.createdAt ?? auth?.createdAt ?? null,
            }}
            exams={exams}
            events={events}
            note={note}
            grades={grades}
            logins={logins}
        />
    );
}
