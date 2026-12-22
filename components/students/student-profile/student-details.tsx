import { Typography } from "@/components/ui/typography";
import {
    CalendarCheck,
    Clock,
    Fingerprint,
    type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Student } from "@/types/student";
import type { Locale } from "@/i18n/config";
import { getTranslator } from "@/i18n/server";
import { formatDateTime, formatRelative } from "@/utils/date";
import styles from "./student-profile.module.css";

type Props = {
    student: Student;
    /** Идентификатор нужен только администратору. */
    admin: boolean;
};

/** Данные, которых нет в шапке и в панели билета: активность и идентификатор. */
export async function StudentDetails({ student, admin }: Props) {
    const { t, locale } = await getTranslator();
    const { id, lastLoginAt, createdAt } = student;
    const justNow = t("common.justNow");

    return (
        <section className={styles.panel}>
            <Typography type="body-xs" as="h2" className="eyebrow">{t("profile.details.title")}</Typography>

            <dl className={styles.list}>
                <Row icon={Clock} label={t("profile.details.lastLogin")}>
                    {lastLoginAt
                        ? (
                                <Moment iso={lastLoginAt} locale={locale} justNow={justNow} />
                            )
                        : (
                                t("profile.details.never")
                            )}
                </Row>

                {createdAt && (
                    <Row icon={CalendarCheck} label={t("profile.details.firstLogin")}>
                        <Moment iso={createdAt} locale={locale} justNow={justNow} />
                    </Row>
                )}

                {admin && (
                    <Row icon={Fingerprint} label={t("profile.details.id")}>
                        <span className={styles.mono}>{id}</span>
                    </Row>
                )}
            </dl>
        </section>
    );
}

function Row({
    icon: Icon,
    label,
    children,
}: {
    icon: LucideIcon;
    label: string;
    children: ReactNode;
}) {
    return (
        <div className={styles.row}>
            <dt>
                <span className={styles.rowIcon} aria-hidden>
                    <Icon />
                </span>
                {label}
            </dt>
            <dd>{children}</dd>
        </div>
    );
}

/** Дата и, мелким шрифтом, «сколько прошло». */
function Moment({
    iso,
    locale,
    justNow,
}: {
    iso: string;
    locale: Locale;
    justNow: string;
}) {
    return (
        <time dateTime={iso}>
            {formatDateTime(iso, locale)}
            <span className={styles.sub}>
                {formatRelative(iso, locale, justNow)}
            </span>
        </time>
    );
}
