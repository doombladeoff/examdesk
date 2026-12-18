import Link from "next/link";
import { ExternalLink, Ticket } from "lucide-react";
import { parseTicketLink } from "@/lib/ticketPreview";
import type { Student } from "@/types/student";
import { cn } from "@/utils/cn";
import { stagger } from "@/utils/css";
import { getHostname } from "@/utils/url";
import { AddTicketLink } from "./add-ticket-link";
import { DeleteTicket } from "./delete-ticket";
import styles from "./student-profile.module.css";

type Props = {
  student: Student;
  /** Без прав администратора: только просмотр, без изменения билета. */
  admin: boolean;
};

export function StudentTicket({ student, admin }: Props) {
  const { id, email, ticketNumber, choice, ticketUrl } = student;
  const assigned = ticketNumber != null || !!choice;
  const link = parseTicketLink(ticketUrl);

  return (
    <aside
      className={cn(styles.panel, "fade-in")}
      style={stagger(2)}
      aria-labelledby="student-ticket"
    >
      <h2 id="student-ticket" className="eyebrow">
        Билет
      </h2>

      {!assigned ? (
        <>
          <div className={styles.body}>
            <div className={styles.empty}>
              <Ticket className={styles.emptyIcon} aria-hidden />
              <p className={styles.emptyTitle}>Билет не назначен</p>
              <p className={styles.emptyText}>
                {admin
                  ? "Он появится после загрузки таблицы ответов."
                  : "Он появится здесь, когда преподаватель внесёт ваш выбор."}
              </p>
            </div>
          </div>
          {admin && (
            <div className={styles.actions}>
              <Link href="/admin/answers" className="btn btn-secondary">
                Загрузить ответы
              </Link>
            </div>
          )}
        </>
      ) : (
        <>
          <div className={styles.body}>
            {ticketNumber != null ? (
              <>
                <p className={styles.number}>
                  <span className={styles.numberSign}>№</span>
                  {ticketNumber}
                </p>
              </>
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
                    ? "Ссылка на билет указана неверно."
                    : "Ссылка на билет указана неверно. Сообщите преподавателю."
                  : admin
                    ? "Ссылка на этот билет пока не добавлена."
                    : "Ссылка на билет пока не добавлена."}
              </p>
            )}
          </div>

          {(link || admin) && (
            <div className={styles.actions}>
              {link && (
                <>
                  <a
                    className="btn btn-primary btn-lg"
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Открыть билет
                    <ExternalLink size={16} aria-hidden />
                  </a>
                  <p className={styles.host}>{getHostname(link.href)}</p>
                </>
              )}

              {admin && (
                <>
                  {!link && (
                    <AddTicketLink
                      uid={id}
                      email={email}
                      label={ticketUrl ? "Исправить ссылку" : "Добавить ссылку"}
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
