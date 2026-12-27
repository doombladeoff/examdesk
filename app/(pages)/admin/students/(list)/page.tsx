import type { Metadata } from "next";
import { Suspense } from "react";
import { ImportGroup } from "@/components/students/groups/import-group";
import { StudentsSkeleton } from "@/components/students/list/students-skeleton";
import { StudentsTable } from "@/components/students/list/students-table";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("meta.students") };
}

export default async function StudentsPage() {
    const { t } = await getTranslator();

    return (
        <PageStack>
            <PageHeader
                title={t("meta.students")}
                hint={t("students.pageHint")}
                action={<Messages ns={["students"]}><ImportGroup /></Messages>}
            />
            <Suspense fallback={<StudentsSkeleton label={t("students.loading")} groupsTitle={t("students.groups.title")} />}>
                <StudentsTable />
            </Suspense>
        </PageStack>
    );
}
