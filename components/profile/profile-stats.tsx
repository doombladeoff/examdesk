import type { LucideIcon } from "lucide-react";
import styles from "./profile.module.css";

export type ProfileStat = { icon: LucideIcon; label: string; value: string | number };

/** Главные цифры о человеке одной строкой. */
export function ProfileStats({ items }: { items: ProfileStat[] }) {
    return (
        <dl className={styles.stats}>
            {items.map(({ icon: Icon, label, value }) => (
                <div key={label} className={styles.stat}>
                    <dt>
                        <Icon aria-hidden />
                        {label}
                    </dt>
                    <dd>{value}</dd>
                </div>
            ))}
        </dl>
    );
}
