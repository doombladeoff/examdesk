import { Skeleton, sk } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";
import styles from "./student-profile.module.css";

/** Те же контейнеры, что у StudentProfile: размеры совпадают, прыжка нет. */
export function StudentProfileSkeleton({
  admin = true,
}: {
  /** В личном кабинете нет ссылки «Студенты». */
  admin?: boolean;
}) {
  return (
    <div
      className={styles.root}
      aria-busy="true"
      aria-label="Загрузка студента"
    >
      {admin && <Skeleton className={sk.backLink} />}

      <section className={styles.hero}>
        <Skeleton className={sk.heroAvatar} />
        <div className={styles.heroBody}>
          <Skeleton className={sk.heroTitle} />
          <Skeleton className={sk.heroText} />
          <div className={styles.chips}>
            <Skeleton className={sk.heroChip} />
            <Skeleton className={sk.heroChip} />
            <Skeleton className={sk.heroChip} />
          </div>
        </div>
      </section>

      <div className={styles.layout}>
        <section className={styles.panel}>
          <Skeleton className={sk.ticketLabel} />
          <div className={styles.list}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={styles.row}>
                <Skeleton className={sk.rowLabel} />
                <Skeleton className={sk.rowValue} />
              </div>
            ))}
          </div>
        </section>

        <aside className={styles.panel}>
          <Skeleton className={sk.ticketLabel} />
          <div className={cn(styles.body)}>
            <Skeleton className={sk.ticketNumber} />
          </div>
          <div className={styles.actions}>
            <Skeleton className={sk.ticketCta} />
          </div>
        </aside>
      </div>
    </div>
  );
}
