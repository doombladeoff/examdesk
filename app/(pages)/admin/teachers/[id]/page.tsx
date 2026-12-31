import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProfileSkeleton } from "@/components/profile/profile-skeleton";
import { TeacherProfile } from "@/components/teachers/profile/teacher-profile";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/guards";
import { listTeacherRuns } from "@/lib/exams/exam-runs";
import { listLogins } from "@/lib/logins/logins";
import { getTeacher } from "@/lib/teachers/teachers";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("teachers.one") };
}

type Props = { params: Promise<{ id: string }> };

export default async function TeacherPage({ params }: Props) {
    const { t } = await getTranslator();

    return (
        <Suspense fallback={<ProfileSkeleton label={t("common.loading")} />}>
            <Teacher params={params} />
        </Suspense>
    );
}

async function Teacher({ params }: Props) {
    const { id } = await params;
    const [, teacher, runs, logins] = await Promise.all([requireAdmin(), getTeacher(id), listTeacherRuns(id), listLogins(id)]);
    if (!teacher) notFound();

    return <TeacherProfile teacher={teacher} runs={runs} logins={logins} />;
}
