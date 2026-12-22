import { Typography } from "@/components/ui/typography";
import type { Metadata } from "next";
import { Suspense } from "react";
import { StudentsSkeleton } from "@/components/students/students-skeleton";
import { StudentsTable } from "@/components/students/students-table";
import { getTranslator } from "@/i18n/server";
import { Users } from "lucide-react";
import styles from "./students-page.module.css";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("meta.students") };
}

export default async function StudentsPage() {
    const { t } = await getTranslator();

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <span className={styles.icon} aria-hidden><Users /></span>
                <div>
                    <Typography type="h1" className={styles.title}>{t("meta.students")}</Typography>
                    <Typography type="body-sm" color="muted" className={styles.hint}>{t("students.pageHint")}</Typography>
                </div>
            </header>
            <Suspense fallback={<StudentsSkeleton label={t("students.loading")} />}>
                <StudentsTable />
            </Suspense>
        </div>
    );
}
