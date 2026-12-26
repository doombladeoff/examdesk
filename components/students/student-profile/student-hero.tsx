import { GraduationCap, Mail } from "lucide-react";
import { CopyButton } from "@/components/ui/actions/copy-button";
import { Avatar } from "@/components/ui/data/avatar";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { BackLink } from "@/components/ui/layout/back-link";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import type { StudentExam } from "@/lib/students/student-exams";
import type { Student } from "@/types/student";
import { studentGroups } from "@/utils/students/student-groups";
import styles from "./student-profile.module.css";

/** Шапка профиля: имя, почта, группы и идёт ли сейчас его экзамен. */
export async function StudentHero({ student, exams }: { student: Student; exams: StudentExam[] }) {
    const { t } = await getTranslator();
    const { name, email, group, photo } = student;
    const groups = studentGroups(group, exams);
    const active = exams.some(exam => exam.active);

    return (
        <>
            <BackLink href="/admin/students">{t("profile.back")}</BackLink>

            <section className={styles.hero}>
                <Avatar size="xl" name={name} email={email} photo={photo} eager />

                <div className={styles.heroBody}>
                    <Typography type="h1" className={styles.name}>{name || t("profile.noName")}</Typography>

                    {email && (
                        <div className={styles.email}>
                            <span>{email}</span>
                            <CopyButton value={email} label={t("profile.copyEmail")} />
                        </div>
                    )}

                    {(groups.length > 0 || active) && (
                        <div className={styles.chips}>
                            {active && <StatusPill tone="ok">{t("home.examActive")}</StatusPill>}
                            {groups.map(item => (
                                <span key={item} className={styles.chip}>
                                    <GraduationCap aria-hidden />
                                    {item}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {email && (
                    <a className="btn btn-secondary" href={`mailto:${email}`}>
                        <Mail size={16} aria-hidden />
                        {t("profile.write")}
                    </a>
                )}
            </section>
        </>
    );
}
