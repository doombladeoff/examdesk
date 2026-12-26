import type { ReactNode } from "react";
import { CopyButton } from "@/components/ui/actions/copy-button";
import { LocalTime } from "@/components/ui/data/local-time";
import { Section } from "@/components/ui/layout/section";
import { getTranslator } from "@/i18n/server";
import type { StudentExam } from "@/lib/students/student-exams";
import type { Student } from "@/types/student";
import { studentGroups } from "@/utils/students/student-groups";
import { EditGroup } from "./edit-group";
import styles from "./student-profile.module.css";

/** Сведения о студенте, которых нет в шапке. */
export async function StudentDetails({ student, exams }: { student: Student; exams: StudentExam[] }) {
    const { t } = await getTranslator();
    const { id, name, email, group, lastLoginAt, createdAt } = student;
    const groups = studentGroups(group, exams);
    // Имя в аккаунте студент выбирает сам, поэтому важно, как его записал преподаватель
    const listed = [...new Set(exams.map(exam => exam.student.name).filter(item => item && item !== name.trim()))];

    return (
        <Section id="student-details" title={t("profile.details.title")}>
            <dl className={styles.card}>
                {listed.length > 0 && <Row label={t("profile.details.listedAs")}>{listed.join(", ")}</Row>}
                <Row label={t("profile.group.field")} action={<EditGroup uid={id} email={email} group={group} suggested={groups[0] ?? ""} />}>
                    {groups.join(", ") || "—"}
                </Row>
                <Row label={t("profile.details.lastLogin")}>
                    {lastLoginAt ? <LocalTime iso={lastLoginAt} /> : t("profile.details.never")}
                </Row>
                {createdAt && <Row label={t("profile.details.firstLogin")}><LocalTime iso={createdAt} /></Row>}
                <Row label={t("profile.details.id")} action={<CopyButton value={id} label={t("profile.copyId")} />}>
                    <span className={styles.mono}>{id}</span>
                </Row>
            </dl>
        </Section>
    );
}

function Row({ label, action, children }: { label: string; action?: ReactNode; children: ReactNode }) {
    return (
        <div className={styles.row}>
            <dt>{label}</dt>
            <dd>
                {children}
                {action}
            </dd>
        </div>
    );
}
