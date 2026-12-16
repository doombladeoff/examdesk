import { parseTicketLink } from "@/lib/ticketPreview";
import styles from "./TicketCard.module.css";

type Props = {
  loading?: boolean;
  choice?: string;
  ticketNumber?: number | null;
  ticketUrl?: string;
};

export default function TicketCard({
  loading = false,
  choice,
  ticketNumber,
  ticketUrl,
}: Props) {
  if (loading) {
    return (
      <section className={styles.card} aria-busy="true">
        <p className={styles.muted}>Загружаю билет…</p>
      </section>
    );
  }

  const hasTicket = ticketNumber != null || !!choice;
  const link = parseTicketLink(ticketUrl);

  return (
    <section className={styles.card}>
      <h2 className={styles.heading}>Ваш билет</h2>

      {!hasTicket ? (
        <p className={styles.muted}>
          Билет пока не назначен. Он появится здесь, когда преподаватель внесёт
          ваш выбор.
        </p>
      ) : (
        <>
          <p className={styles.ticket}>
            {choice || `Білет ${ticketNumber}`}
            {ticketNumber != null && (
              <span className={styles.number}>№ {ticketNumber}</span>
            )}
          </p>

          {link ? (
            <>
              <a
                className={styles.button}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                Открыть билет
              </a>

              {/*{link.embed ? (
                <div className={styles.preview}>
                  <iframe
                    className={styles.frame}
                    src={link.embed}
                    title={`Предпросмотр: ${choice || "билет"}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    sandbox="allow-scripts allow-same-origin allow-popups"
                  />
                  <p className={styles.hint}>
                    Если предпросмотр не открылся, нажмите «Открыть билет».
                  </p>
                </div>
              ) : (
                <p className={styles.hint}>
                  Предпросмотр доступен для PDF и файлов Google Drive.
                </p>
              )}*/}
            </>
          ) : (
            <p className={styles.muted}>
              {ticketUrl
                ? "Ссылка на билет указана неверно. Сообщите преподавателю."
                : "Ссылка на билет пока не добавлена."}
            </p>
          )}
        </>
      )}
    </section>
  );
}
