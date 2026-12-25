import { Typography } from "@/components/ui/typography";
import Link from "next/link";
import { ClipboardList, ExternalLink, Link2, Ticket } from "lucide-react";
import { parseTicketLink } from "@/lib/tickets/ticket-link";
import { getTranslator } from "@/i18n/server";
import type { Student } from "@/types/student";
import { getHostname } from "@/utils/url/url";
import { AddTicketLink } from "./add-ticket-link";
import { DeleteTicket } from "./delete-ticket";
import { DeleteTicketLink } from "./delete-ticket-link";
import styles from "./student-profile.module.css";

/** Билет студента и действия администратора с ним. */
export async function StudentTicket({ student }: { student: Student }) {
    const { t } = await getTranslator();
    const { id, email, ticketNumber, choice, ticketUrl } = student;
    const link = parseTicketLink(ticketUrl);

    if (ticketNumber == null && !choice) {
        return (
            <aside className={styles.panel} aria-labelledby="student-ticket">
                <Typography type="h2" id="student-ticket" className="eyebrow">{t("profile.ticket.title")}</Typography>
                <div className={styles.body}>
                    <div className={styles.empty}>
                        <Ticket className={styles.emptyIcon} aria-hidden />
                        <Typography type="body" className={styles.emptyTitle}>{t("profile.ticket.emptyTitle")}</Typography>
                        <Typography type="body" className={styles.emptyText}>{t("profile.ticket.emptyAdmin")}</Typography>
                    </div>
                </div>
                <div className={styles.actions}>
                    <Link href="/exam" className="btn btn-secondary">
                        <ClipboardList size={16} aria-hidden />
                        {t("shell.nav.exam")}
                    </Link>
                </div>
            </aside>
        );
    }

    return (
        <aside className={styles.panel} aria-labelledby="student-ticket">
            <Typography type="h2" id="student-ticket" className="eyebrow">{t("profile.ticket.title")}</Typography>

            <div className={styles.body}>
                {ticketNumber != null
                    ? (
                            <Typography type="body" className={styles.number}>
                                <span className={styles.numberSign}>№</span>
                                {ticketNumber}
                            </Typography>
                        )
                    : <Typography type="body" className={styles.choiceLarge}>{choice}</Typography>}

                {!link && (
                    <Typography
                        type="body-sm"
                        color="muted"
                        className={ticketUrl ? styles.hintDanger : styles.hint}
                        role="status"
                    >
                        {t(ticketUrl ? "profile.ticket.invalidAdmin" : "profile.ticket.missingAdmin")}
                    </Typography>
                )}
            </div>

            <div className={styles.actions}>
                {link && (
                    <>
                        <a
                            className="btn btn-primary btn-lg"
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {t("profile.ticket.open")}
                            <ExternalLink size={16} aria-hidden />
                        </a>
                        <Typography type="body" className={styles.host}>
                            <Link2 size={14} aria-hidden />
                            {getHostname(link.href)}
                        </Typography>
                    </>
                )}
                {ticketUrl && <DeleteTicketLink uid={id} email={email} />}
                {!link && (
                    <AddTicketLink
                        uid={id}
                        email={email}
                        label={t(ticketUrl ? "profile.ticket.fixLink" : "profile.ticket.addLink")}
                    />
                )}
                <DeleteTicket
                    uid={id}
                    email={email}
                    ticketLabel={ticketNumber != null ? `№ ${ticketNumber}` : `«${choice}»`}
                />
            </div>
        </aside>
    );
}
