import { Upload } from "lucide-react";
import { StudentsSkeleton } from "@/components/students/list/students-skeleton";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { getTranslator } from "@/i18n/server";

/** Те же заголовок, группы и таблица, что на самой странице. Кнопка только занимает своё место. */
export default async function Loading() {
    const { t } = await getTranslator();

    return (
        <PageStack>
            <PageHeader
                title={t("meta.students")}
                hint={t("students.pageHint")}
                action={(
                    <span className="btn btn-primary" aria-hidden>
                        <Upload size={18} />
                        {t("students.groups.import")}
                    </span>
                )}
            />
            <StudentsSkeleton label={t("students.loading")} groupsTitle={t("students.groups.title")} />
        </PageStack>
    );
}
