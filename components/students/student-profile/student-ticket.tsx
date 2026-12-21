import Link from "next/link";
import { ExternalLink, Link2, Ticket, Upload } from "lucide-react";
import { parseTicketLink } from "@/lib/ticketPreview";
import { getTranslator } from "@/i18n/server";
import type { Student } from "@/types/student";
import { getHostname } from "@/utils/url";
import { AddTicketLink } from "./add-ticket-link";
import { DeleteTicket } from "./delete-ticket";
import { DeleteTicketLink } from "./delete-ticket-link";
import { OpenTicketButton } from "./ticket-session";
import { ExternalTicketLink } from "./exam-availability";
import styles from "./student-profile.module.css";

type Props = {
  student: Student;
  admin: boolean;
  /** Студент с контролем окна: «Открыть билет» открывает предпросмотр на странице. */
  exam?: boolean;
  home?: boolean;
};

export async function StudentTicket({ student, admin, exam = false, home = false }: Props) {
  const { t } = await getTranslator();
  const { id, email, ticketNumber, choice, ticketUrl } = student;
  const assigned = ticketNumber != null || !!choice;
  const link = parseTicketLink(ticketUrl);

  const emptyText = admin
    ? t("profile.ticket.emptyAdmin")
    : t("profile.ticket.emptyStudent");

  return (
    <aside className={home ? `${styles.panel} ${styles.ticketCard}` : styles.panel} aria-labelledby="student-ticket">
      <h2 id="student-ticket" className={home ? styles.ticketHeading : "eyebrow"}>
        {home && <span className={styles.ticketIcon} aria-hidden><Ticket size={20} /></span>}
        {t("profile.ticket.title")}
      </h2>

      {!assigned ? (
        <>
          <div className={styles.body}>
            <div className={styles.empty}>
              <Ticket className={styles.emptyIcon} aria-hidden />
              <p className={styles.emptyTitle}>{t("profile.ticket.emptyTitle")}</p>
              <p className={styles.emptyText}>{emptyText}</p>
            </div>
          </div>
          {admin && (
            <div className={styles.actions}>
              <Link href="/admin/assign-tickets" className="btn btn-secondary">
                <Upload size={16} aria-hidden />
                {t("profile.ticket.uploadAnswers")}
              </Link>
            </div>
          )}
        </>
      ) : (
        <>
          <div className={styles.body}>
            {ticketNumber != null ? (
              <p className={styles.number}>
                <span className={styles.numberSign}>№</span>
                {ticketNumber}
              </p>
            ) : (
              <p className={styles.choiceLarge}>{choice}</p>
            )}

            {!link && (
              <p
                className={ticketUrl ? styles.hintDanger : styles.hint}
                role="status"
              >
                {ticketUrl
                  ? admin
                    ? t("profile.ticket.invalidAdmin")
                    : t("profile.ticket.invalidStudent")
                  : admin
                    ? t("profile.ticket.missingAdmin")
                    : t("profile.ticket.missingStudent")}
              </p>
            )}
          </div>

          {(link || admin) && (
            <div className={styles.actions}>
              {link && exam && <OpenTicketButton />}

              {link && !exam && !admin && <ExternalTicketLink href={link.href} />}

              {link && !exam && admin && (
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
                  <p className={styles.host}>
                    <Link2 size={14} aria-hidden />
                    {getHostname(link.href)}
                  </p>
                </>
              )}

              {admin && (
                <>
                  {ticketUrl && <DeleteTicketLink uid={id} email={email} />}
                  {!link && (
                    <AddTicketLink
                      uid={id}
                      email={email}
                      label={
                        ticketUrl
                          ? t("profile.ticket.fixLink")
                          : t("profile.ticket.addLink")
                      }
                    />
                  )}

                  <DeleteTicket
                    uid={id}
                    email={email}
                    ticketLabel={
                      ticketNumber != null ? `№ ${ticketNumber}` : `«${choice}»`
                    }
                  />
                </>
              )}
            </div>
          )}
        </>
      )}
    </aside>
  );
}
