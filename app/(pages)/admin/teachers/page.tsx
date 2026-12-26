import type { Metadata } from "next";
import { Suspense } from "react";
import { TeachersList } from "@/components/teachers/list/teachers-list";
import { PageSkeleton } from "@/components/ui/feedback/skeleton/page-skeleton";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/guards";
import { listTeacherRuns } from "@/lib/exams/exam-runs";
import { listTeachers } from "@/lib/teachers/teachers";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("shell.nav.teachers") };
}

export default function TeachersPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Teachers />
        </Suspense>
    );
}

async function Teachers() {
    await requireAdmin();
    const [{ t }, teachers] = await Promise.all([getTranslator(), listTeachers()]);
    const runs = await Promise.all(teachers.map(teacher => listTeacherRuns(teacher.id)));

    return (
        <PageStack>
            <PageHeader title={t("shell.nav.teachers")} hint={t("teachers.pageHint")} />
            <TeachersList teachers={teachers.map((teacher, i) => ({ ...teacher, runs: runs[i].length }))} />
        </PageStack>
    );
}
