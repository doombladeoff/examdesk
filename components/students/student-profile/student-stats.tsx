import { AppWindow, ClipboardList, Clock3, Hourglass } from "lucide-react";
import { ProfileStats } from "@/components/profile/profile-stats";
import { getTranslator } from "@/i18n/server";
import { formatDuration, formatRelative } from "@/utils/date/date";
import type { AbsenceSummary } from "@/utils/tracking/summarize-absence";

/** absence null: уходы не отслеживаются. */
type Props = { exams: number; absence: AbsenceSummary | null; lastLoginAt: string | null };

/** Главные цифры о студенте. */
export async function StudentStats({ exams, absence, lastLoginAt }: Props) {
    const { t, locale } = await getTranslator();

    return (
        <ProfileStats
            items={[
                { icon: ClipboardList, label: t("profile.stats.exams"), value: exams },
                ...(absence
                    ? [
                            { icon: AppWindow, label: t("profile.stats.leaves"), value: absence.count },
                            { icon: Hourglass, label: t("profile.stats.away"), value: absence.totalMs ? formatDuration(absence.totalMs, locale) : "—" },
                        ]
                    : []),
                {
                    icon: Clock3,
                    label: t("profile.details.lastLogin"),
                    value: lastLoginAt ? formatRelative(lastLoginAt, locale, t("common.justNow")) : t("profile.details.never"),
                },
            ]}
        />
    );
}
