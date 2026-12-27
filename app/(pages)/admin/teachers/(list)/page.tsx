import type { Metadata } from "next";
import { TeachersList } from "@/components/teachers/list/teachers-list";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/guards";
import { listTeachers } from "@/lib/teachers/teachers";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("shell.nav.teachers") };
}

export default async function TeachersPage() {
    // Проверка прав и чтение идут параллельно: без прав до вывода дело не дойдёт
    const [, { t }, teachers] = await Promise.all([requireAdmin(), getTranslator(), listTeachers()]);

    return (
        <PageStack>
            <PageHeader title={t("shell.nav.teachers")} hint={t("teachers.pageHint")} />
            <TeachersList teachers={teachers} />
        </PageStack>
    );
}
