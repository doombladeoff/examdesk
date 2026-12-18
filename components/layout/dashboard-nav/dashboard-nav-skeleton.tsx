import { cn } from "@/utils/cn";
import { Skeleton, sk } from "../../ui/skeleton";
import styles from "./dashboard-nav.module.css";

export function DashboardNavSkeleton() {
  return (
    <aside className={styles.nav} aria-busy="true" aria-label="Загрузка меню">
      <Skeleton className={sk.navProfile} />
      <div className={styles.navContent}>
        <p className={cn("eyebrow", styles.title)}>Личный кабинет</p>
        {/* Столько же строк, сколько в меню администратора: без скачка высоты */}
        <Skeleton className={sk.navLink} />
        <Skeleton className={sk.navLink} />
      </div>
    </aside>
  );
}
