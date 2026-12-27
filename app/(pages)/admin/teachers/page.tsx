import type { Metadata } from "next";
import { Suspense } from "react";
import { TeachersList } from "@/components/teachers/list/teachers-list";
import { PageSkeleton } from "@/components/ui/feedback/skeleton/page-skeleton";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/guards";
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
    // Проверка прав и чтение идут параллельно: без прав до вывода дело не дойдёт
    const [, { t }, teachers] = await Promise.all([requireAdmin(), getTranslator(), listTeachers()]);

    return (
        <PageStack>
            <PageHeader title={t("shell.nav.teachers")} hint={t("teachers.pageHint")} />
            <TeachersList teachers={teachers} />
        </PageStack>
    );
}
