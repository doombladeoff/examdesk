import { Typography } from "@/components/ui/typography";
import Link from "next/link";
import { ChevronLeft, GraduationCap, Mail } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { getTranslator } from "@/i18n/server";
import type { Student } from "@/types/student";
import styles from "./student-profile.module.css";

type Props = {
    student: Student;
    /** В режиме студента нет ссылки в админку. */
    admin: boolean;
    home?: boolean;
};

/**
 * Шапка профиля: кто это (имя, почта, группа). Билет показывает только
 * панель «Билет», входы и идентификатор: панель «Данные»,
 * поэтому нигде ничего не повторяется.
 */
export async function StudentHero({ student, admin, home = false }: Props) {
    const { t } = await getTranslator();
    const { name, email, group, photo } = student;

    return (
        <>
            {admin && (
                <Link href="/admin/students" className={styles.back}>
                    <ChevronLeft size={20} aria-hidden />
                    {t("profile.back")}
                </Link>
            )}

            <section className={home ? `${styles.hero} ${styles.homeHero}` : styles.hero}>
                <Avatar size={home ? "md" : "xl"} name={name} email={email} photo={photo} eager />

                <div className={styles.heroBody}>
                    {home && <Typography type="body" className={styles.homeLabel}>{t("home.title")}</Typography>}
                    <Typography type="h1" className={styles.name}>{name || t("profile.noName")}</Typography>

                    {email && (
                        <Typography type="body-sm" color="muted" className={styles.email}>
                            <Mail size={16} aria-hidden />
                            {email}
                        </Typography>
                    )}

                    {group && (
                        <ul
                            className={styles.chips}
                            aria-label={
                                admin ? t("profile.groupAdmin") : t("profile.groupSelf")
                            }
                        >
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
