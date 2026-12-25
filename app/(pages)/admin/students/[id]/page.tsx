import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StudentProfile } from "@/components/students/student-profile";
import { StudentProfileSkeleton } from "@/components/students/student-profile/student-profile-skeleton";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/guards";
import { getStudent } from "@/lib/students/students";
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
        <Suspense fallback={<StudentProfileSkeleton label={t("profile.loading")} />}>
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
    const auth
        = student.photo && student.createdAt ? null : await getUserAuthInfo(id);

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
