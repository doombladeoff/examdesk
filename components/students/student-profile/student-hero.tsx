import Link from "next/link";
import { Eye, GraduationCap } from "lucide-react";
import { ProfileHero } from "@/components/profile/profile-hero";
import profile from "@/components/profile/profile.module.css";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { getTranslator } from "@/i18n/server";
import type { StudentExam } from "@/lib/students/student-exams";
import type { Student } from "@/types/student";
import { studentGroups } from "@/utils/students/student-groups";

/** Шапка профиля студента: группы и идёт ли сейчас его экзамен. */
export async function StudentHero({ student, exams }: { student: Student; exams: StudentExam[] }) {
    const { t } = await getTranslator();
    const groups = studentGroups(student.group, exams);
    const active = exams.some(exam => exam.active);

    return (
        <ProfileHero
            back={{ href: "/admin/students", label: t("profile.back") }}
            person={student}
            action={(
                <Link className="btn btn-secondary" href={`/admin/students/${encodeURIComponent(student.id)}/view`} prefetch={false}>
                    <Eye size={16} aria-hidden />
                    {t("profile.view.open")}
                </Link>
            )}
        >
            {(groups.length > 0 || active) && (
                <>
                    {active && <StatusPill tone="ok">{t("home.examActive")}</StatusPill>}
                    {groups.map(item => (
                        <span key={item} className={profile.chip}>
                            <GraduationCap aria-hidden />
                            {item}
                        </span>
                    ))}
                </>
            )}
        </ProfileHero>
    );
}
