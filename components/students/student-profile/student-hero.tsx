import { Typography } from "@/components/ui/typography";
import { GraduationCap, Mail } from "lucide-react";
import { Avatar } from "@/components/ui/data/avatar";
import { BackLink } from "@/components/ui/layout/back-link";
import { getTranslator } from "@/i18n/server";
import type { Student } from "@/types/student";
import styles from "./student-profile.module.css";

/**
 * Шапка профиля: кто это (имя, почта, группа). Билет показывает только
 * панель «Билет», входы и идентификатор: панель «Данные»,
 * поэтому нигде ничего не повторяется.
 */
export async function StudentHero({ student }: { student: Student }) {
    const { t } = await getTranslator();
    const { name, email, group, photo } = student;

    return (
        <>
            <BackLink href="/admin/students">{t("profile.back")}</BackLink>

            <section className={styles.hero}>
                <Avatar size="xl" name={name} email={email} photo={photo} eager />

                <div className={styles.heroBody}>
                    <Typography type="h1" className={styles.name}>{name || t("profile.noName")}</Typography>

                    {email && (
                        <Typography type="body-sm" color="muted" className={styles.email}>
                            <Mail size={16} aria-hidden />
                            {email}
                        </Typography>
                    )}

                    {group && (
                        <ul className={styles.chips} aria-label={t("profile.groupAdmin")}>
                            <li className="badge badge-ok">
                                <GraduationCap aria-hidden />
                                {group}
                            </li>
                        </ul>
                    )}
                </div>
            </section>
        </>
    );
}
