import Link from "next/link";
import { ChevronRight, Presentation } from "lucide-react";
import { TeacherAccess } from "@/components/teachers/access/teacher-access";
import { Avatar } from "@/components/ui/data/avatar";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { getTranslator } from "@/i18n/server";
import type { Teacher } from "@/types/teacher";
import { formatRelative } from "@/utils/date/date";
import styles from "./teachers-list.module.css";

type Item = Teacher & { /** Сколько экзаменов провёл. */ runs: number };

/** Список преподавателей. Вся строка ведёт на страницу преподавателя. */
export async function TeachersList({ teachers }: { teachers: Item[] }) {
    const { t, plural, locale } = await getTranslator();

    if (!teachers.length) {
        return (
            <div className={styles.panel}>
                <EmptyState icon={Presentation} title={t("teachers.empty")} />
            </div>
        );
    }

    return (
        <ul className={styles.panel}>
            {teachers.map(({ id, name, email, photo, runs, lastLoginAt, hasAccess }) => (
                <li key={id} className={styles.row}>
                    <Avatar name={name} email={email} photo={photo} />
                    <div className={styles.person}>
                        <Link href={`/admin/teachers/${encodeURIComponent(id)}`} prefetch={false} className={styles.link}>
                            {name || email || t("profile.noName")}
                        </Link>
                        <span className={styles.email}>{email}</span>
                    </div>
                    <div className={styles.access}><TeacherAccess granted={hasAccess} /></div>
                    <span className={styles.meta}>{plural("teachers.runsPlural", runs)}</span>
                    <span className={styles.meta}>
                        {lastLoginAt
                            ? t("teachers.lastLogin", { when: formatRelative(lastLoginAt, locale, t("common.justNow")) })
                            : t("profile.details.never")}
                    </span>
                    <ChevronRight className={styles.arrow} size={18} aria-hidden />
                </li>
            ))}
        </ul>
    );
}
