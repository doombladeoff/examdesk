import { ProfileRow } from "@/components/profile/profile-row";
import profile from "@/components/profile/profile.module.css";
import { CopyButton } from "@/components/ui/actions/copy-button";
import { LocalTime } from "@/components/ui/data/local-time";
import { Section } from "@/components/ui/layout/section";
import { getTranslator } from "@/i18n/server";
import type { StudentExam } from "@/lib/students/student-exams";
import type { Student } from "@/types/student";
import { studentGroups } from "@/utils/students/student-groups";
import { EditGroup } from "./edit-group";

/** Сведения о студенте, которых нет в шапке. */
export async function StudentDetails({ student, exams }: { student: Student; exams: StudentExam[] }) {
    const { t } = await getTranslator();
    const { id, name, email, group, lastLoginAt, createdAt } = student;
    const groups = studentGroups(group, exams);
    // Имя в аккаунте студент выбирает сам, поэтому важно, как его записал преподаватель
    const listed = [...new Set(exams.map(exam => exam.student.name).filter(item => item && item !== name.trim()))];

    return (
        <Section id="student-details" title={t("profile.details.title")}>
            <dl className={profile.card}>
                {listed.length > 0 && <ProfileRow label={t("profile.details.listedAs")}>{listed.join(", ")}</ProfileRow>}
                <ProfileRow label={t("profile.group.field")} action={<EditGroup uid={id} email={email} group={group} suggested={groups[0] ?? ""} />}>
                    {groups.join(", ") || "—"}
                </ProfileRow>
                <ProfileRow label={t("profile.details.lastLogin")}>
                    {lastLoginAt ? <LocalTime iso={lastLoginAt} /> : t("profile.details.never")}
                </ProfileRow>
                {createdAt && <ProfileRow label={t("profile.details.firstLogin")}><LocalTime iso={createdAt} /></ProfileRow>}
                <ProfileRow label={t("profile.details.id")} action={<CopyButton value={id} label={t("profile.copyId")} />}>
                    <span className={profile.mono}>{id}</span>
                </ProfileRow>
            </dl>
        </Section>
    );
}
