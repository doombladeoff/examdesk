import { Typography } from "@/components/ui/typography";
import { GraduationCap, Ticket } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { getDriveFileId, parseTicketLink } from "@/lib/ticketPreview";
import type { Student } from "@/types/student";
import { ExternalTicketLink, StudentExamStatus } from "./student-profile/exam-availability";
import { OpenTicketButton, StudentPreview, TicketSessionProvider } from "./student-profile/ticket-session";
import styles from "./student-home.module.css";

export async function StudentHome({ student, ticketHidden = false }: { student: Student; ticketHidden?: boolean }) {
    const { t } = await getTranslator();
    const assigned = student.ticketNumber != null || !!student.choice;
    const link = assigned ? parseTicketLink(student.ticketUrl) : null;
    const fileId = assigned ? getDriveFileId(student.ticketUrl) : null;

    return (
        <Messages ns={["home", "profile"]}>
            <TicketSessionProvider>
                <div className={styles.home}>
                    <header className={styles.identity}>
                        <Avatar name={student.name} email={student.email} photo={student.photo} eager />
                        <div className={styles.identityText}>
                            <Typography type="h1">{student.name || t("profile.noName")}</Typography>
                            {student.email && <Typography type="body-sm" color="muted" className={styles.email}>{student.email}</Typography>}
                        </div>
                        {student.group && (
                            <div className={styles.group}>
                                <span className={styles.groupIcon} aria-hidden><GraduationCap size={20} /></span>
                                <span className={styles.groupText}>
                                    <strong>{student.group}</strong>
                                </span>
                            </div>
                        )}
                    </header>

                    <section className={styles.ticket} aria-labelledby="home-ticket-title">
                        <div className={styles.exam}>
                            <span className={styles.eyebrow}>{t("home.examTitle")}</span>
                            <StudentExamStatus assignedName={student.examName} />
                        </div>
                        <div className={styles.ticketBody}>
                            <div className={styles.ticketTop}>
                                <span className={styles.ticketIcon} aria-hidden><Ticket size={20} /></span>
                                <Typography type="h2" id="home-ticket-title">{t("profile.ticket.title")}</Typography>
                            </div>
                            {assigned
                                ? (
                                        <>
                                            <div className={styles.number}>
                                                {student.ticketNumber != null ? `№ ${student.ticketNumber}` : student.choice}
                                            </div>
                                            {link
                                                ? (
                                                        <div className={styles.action}>
                                                            {fileId ? <OpenTicketButton /> : <ExternalTicketLink href={link.href} />}
                                                        </div>
                                                    )
                                                : ticketHidden
                                                    ? <div className={styles.action}><OpenTicketButton disabled /></div>
                                                    : <Typography type="body" className={styles.note}>{t("profile.ticket.missingStudent")}</Typography>}
                                        </>
                                    )
                                : (
                                        <div className={styles.empty}>
                                            <Typography type="h3">{t("profile.ticket.emptyTitle")}</Typography>
                                            <Typography type="body">{t("profile.ticket.emptyStudent")}</Typography>
                                        </div>
                                    )}
                        </div>
                    </section>

                    {fileId && link && <StudentPreview fileId={fileId} pageNumber={student.ticketNumber ?? 0} />}
                </div>
            </TicketSessionProvider>
        </Messages>
    );
}
