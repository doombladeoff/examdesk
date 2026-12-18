import { parseTicketLink } from "@/lib/ticketPreview";
import { cn } from "@/utils/cn";
import { stagger } from "@/utils/css";
import styles from "./TicketCard.module.css";

type Props = {
  choice?: string;
  ticketNumber?: number | null;
  ticketUrl?: string;
  /** Заголовок карточки. */
  heading?: string;
  /** Текст, если билет не назначен. */
  emptyMessage?: string;
};

export function TicketCard({
  choice,
  ticketNumber,
  ticketUrl,
  heading = "Ваш билет",
  emptyMessage = "Билет пока не назначен. Он появится здесь, когда преподаватель внесёт ваш выбор.",
}: Props) {
  const hasTicket = ticketNumber != null || !!choice;
  const link = parseTicketLink(ticketUrl);

  // Блоки появляются по очереди через CSS fade: работает на SSR без JS
  return (
    <section className={cn("card fade-in", styles.root)}>
      <h2 className="eyebrow">{heading}</h2>

      {!hasTicket ? (
        <p
          className={cn("muted fade-in", styles.message)}
          style={stagger(1)}
        >
          {emptyMessage}
        </p>
      ) : (
        <>
          <p className={cn("fade-in", styles.ticket)} style={stagger(1)}>
            {choice || `Білет ${ticketNumber}`}
            {ticketNumber != null && (
              <span className={styles.number}>№ {ticketNumber}</span>
            )}
          </p>

          {link ? (
            <a
              className={cn("btn btn-primary fade-in", styles.open)}
              style={stagger(2)}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              Открыть билет
            </a>
          ) : (
            <p
              className={cn("muted fade-in", styles.message)}
              style={stagger(2)}
            >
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
