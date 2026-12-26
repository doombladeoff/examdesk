import { Skeleton, sk } from "@/components/ui/feedback/skeleton";
import styles from "./profile.module.css";

/** Те же контейнеры, что у страниц студента и преподавателя: размеры совпадают, прыжка нет. */
export function ProfileSkeleton({ label }: { /** Подпись для скринридера. */ label: string }) {
    return (
        <div className={styles.root} aria-busy="true" aria-label={label}>
            <Skeleton className={sk.backLink} />

            <section className={styles.hero}>
                <Skeleton className={sk.heroAvatar} />
                <div className={styles.heroBody}>
                    <Skeleton className={sk.heroTitle} />
                    <Skeleton className={sk.heroText} />
                    <div className={styles.chips}>
                        <Skeleton className={sk.heroChip} />
                    </div>
                </div>
            </section>

            <div className={styles.stats}>
                {Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className={styles.stat}>
                        <Skeleton className={sk.rowLabel} />
                        <Skeleton className={sk.statValue} />
                    </div>
                ))}
            </div>

            <div className={styles.layout}>
                <Bones rows={3} />
                <Bones rows={4} />
            </div>
        </div>
    );
}

function Bones({ rows }: { rows: number }) {
    return (
        <div className={styles.bones}>
            <Skeleton className={sk.ticketLabel} />
            <div className={styles.card}>
                {Array.from({ length: rows }, (_, i) => (
                    <div key={i} className={styles.row}>
                        <Skeleton className={sk.rowLabel} />
                        <Skeleton className={sk.rowValue} />
                    </div>
                ))}
            </div>
        </div>
    );
}
