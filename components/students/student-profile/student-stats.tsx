import { AppWindow, ClipboardList, Clock3, Hourglass, type LucideIcon } from "lucide-react";
import { getTranslator } from "@/i18n/server";
import { formatDuration, formatRelative } from "@/utils/date/date";
import type { AbsenceSummary } from "@/utils/tracking/summarize-absence";
import styles from "./student-profile.module.css";

type Props = { exams: number; absence: AbsenceSummary; lastLoginAt: string | null };

/** Главные цифры о студенте одной строкой. */
export async function StudentStats({ exams, absence, lastLoginAt }: Props) {
    const { t, locale } = await getTranslator();

    return (
        <dl className={styles.stats}>
            <Stat icon={ClipboardList} label={t("profile.stats.exams")} value={exams} />
            <Stat icon={AppWindow} label={t("profile.stats.leaves")} value={absence.count} />
            <Stat icon={Hourglass} label={t("profile.stats.away")} value={absence.totalMs ? formatDuration(absence.totalMs, locale) : "—"} />
            <Stat
                icon={Clock3}
                label={t("profile.details.lastLogin")}
                value={lastLoginAt ? formatRelative(lastLoginAt, locale, t("common.justNow")) : t("profile.details.never")}
            />
        </dl>
    );
}

function Stat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string | number }) {
    return (
        <div className={styles.stat}>
            <dt>
                <Icon aria-hidden />
                {label}
            </dt>
            <dd>{value}</dd>
        </div>
    );
}
