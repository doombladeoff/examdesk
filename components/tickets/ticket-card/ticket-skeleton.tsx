import { cn } from "@/utils/cn";
import { Skeleton, sk } from "../../ui/skeleton";
import styles from "./TicketCard.module.css";

/** Повторяет геометрию TicketCard: метка, заголовок, кнопка. */
export function TicketSkeleton() {
  return (
    <section
      className={cn("card", styles.root)}
      aria-busy="true"
      aria-label="Загрузка билета"
    >
      <Skeleton className={sk.ticketLabel} />
      <Skeleton className={sk.ticketTitle} />
      <Skeleton className={sk.ticketButton} />
    </section>
  );
}
