import { createHash } from "node:crypto";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import { getDriveFileId, parseTicketLink } from "@/lib/tickets/ticket-link";
import type { Student } from "@/types/student";
import { ExternalTicketLink, StudentExamStatus } from "@/components/students/student-profile/exam-availability";
import { OpenTicketButton, StudentPreview, TicketSessionProvider } from "@/components/students/student-profile/ticket-session";
import styles from "./student-home.module.css";

/** Экзамен глазами студента: состояние, номер билета и кнопка, которая его открывает. */
export async function StudentHome({ student, ticketHidden = false }: { student: Student; ticketHidden?: boolean }) {
    const { t } = await getTranslator();
    const assigned = student.ticketNumber != null || !!student.choice;
    const link = assigned ? parseTicketLink(student.ticketUrl) : null;
    const fileId = assigned ? getDriveFileId(student.ticketUrl) : null;
    // Id файла в браузер не передаём: по нему весь файл открывается прямо на Google Drive
    const version = fileId && createHash("sha256").update(`${fileId}:${student.ticketNumber}`).digest("hex").slice(0, 16);

    return (
        <TicketSessionProvider>
            <section className={styles.card} aria-labelledby="home-ticket-title">
                <StudentExamStatus assignedName={student.examName} />
                {assigned
                    ? (
                            <div className={styles.ticket}>
                                <div className={styles.ticketText}>
                                    <Typography type="body" as="h2" color="muted" id="home-ticket-title" className={styles.label}>
                                        {t("profile.ticket.title")}
                                    </Typography>
                                    <div className={student.ticketNumber != null ? styles.number : styles.choice}>
                                        {student.ticketNumber != null ? `№ ${student.ticketNumber}` : student.choice}
                                    </div>
                                </div>
                                {link
                                    ? <div className={styles.action}>{fileId ? <OpenTicketButton /> : <ExternalTicketLink href={link.href} />}</div>
                                    : ticketHidden
                                        ? <div className={styles.action}><OpenTicketButton disabled /></div>
                                        : <Typography type="body" color="muted">{t("profile.ticket.missingStudent")}</Typography>}
                            </div>
                        )
                    : (
                            <div className={styles.empty}>
                                <Typography type="h5" as="h2" id="home-ticket-title">{t("profile.ticket.emptyTitle")}</Typography>
                                <Typography type="body" color="muted">{t("profile.ticket.emptyStudent")}</Typography>
                            </div>
                        )}
            </section>

            {version && <StudentPreview version={version} />}
        </TicketSessionProvider>
    );
}
