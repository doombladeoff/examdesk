import { ClipboardList, Clock3, Hourglass, Users } from "lucide-react";
import { LoginHistory } from "@/components/profile/logins/login-history";
import { ProfileHero } from "@/components/profile/profile-hero";
import { ProfileRow } from "@/components/profile/profile-row";
import { ProfileStats } from "@/components/profile/profile-stats";
import profile from "@/components/profile/profile.module.css";
import { TeacherAccess } from "@/components/teachers/access/teacher-access";
import { CopyButton } from "@/components/ui/actions/copy-button";
import { LocalTime } from "@/components/ui/data/local-time";
import { Section } from "@/components/ui/layout/section";
import { Typography } from "@/components/ui/typography";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import type { ExamRun } from "@/types/exam-run";
import type { Login } from "@/types/login";
import type { Teacher } from "@/types/teacher";
import { formatDuration, formatRelative } from "@/utils/date/date";
import { summarizeRuns } from "@/utils/exams/summarize-runs";
import { TeacherRuns } from "./teacher-runs";
import styles from "./teacher-profile.module.css";

/** Страница преподавателя: доступ, проведённые экзамены и сведения об аккаунте. */
export async function TeacherProfile({ teacher, runs, logins }: { teacher: Teacher; runs: ExamRun[]; logins: Login[] }) {
    const { t, locale } = await getTranslator();
    const { id, lastLoginAt, createdAt, hasAccess } = teacher;
    const { count, students, totalMs } = summarizeRuns(runs);

    return (
        <Messages ns={["teachers", "home", "profile"]}>
            <div className={profile.root}>
                <ProfileHero back={{ href: "/admin/teachers", label: t("shell.nav.teachers") }} person={teacher}>
                    <TeacherAccess granted={hasAccess} />
                </ProfileHero>
                <ProfileStats
                    items={[
                        { icon: ClipboardList, label: t("teachers.stats.runs"), value: count },
                        { icon: Users, label: t("teachers.stats.students"), value: students },
                        { icon: Hourglass, label: t("teachers.stats.time"), value: totalMs ? formatDuration(totalMs, locale) : "—" },
                        {
                            icon: Clock3,
                            label: t("profile.details.lastLogin"),
                            value: lastLoginAt ? formatRelative(lastLoginAt, locale, t("common.justNow")) : t("profile.details.never"),
                        },
                    ]}
                />
                <div className={profile.layout}>
                    <div className={profile.column}><TeacherRuns runs={runs} /></div>
                    <div className={profile.column}>
                        <Section id="teacher-details" title={t("profile.details.title")}>
                            <dl className={profile.card}>
                                <ProfileRow label={t("profile.details.lastLogin")}>
                                    {lastLoginAt ? <LocalTime iso={lastLoginAt} /> : t("profile.details.never")}
                                </ProfileRow>
                                {createdAt && <ProfileRow label={t("profile.details.firstLogin")}><LocalTime iso={createdAt} /></ProfileRow>}
                                <ProfileRow label={t("profile.details.id")} action={<CopyButton value={id} label={t("profile.copyId")} />}>
                                    <span className={profile.mono}>{id}</span>
                                </ProfileRow>
                            </dl>
                            {!hasAccess && <Typography type="body-sm" color="muted" className={styles.hint}>{t("teachers.noAccessHint")}</Typography>}
                        </Section>
                        <LoginHistory uid={id} logins={logins} />
                    </div>
                </div>
            </div>
        </Messages>
    );
}
