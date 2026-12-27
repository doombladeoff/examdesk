import { percentOf } from "@/utils/math/math";
import styles from "./progress.module.css";

export function Progress({ done, total }: { done: number; total: number }) {
    const percent = percentOf(done, total);

    return (
        <div className={styles.wrap}>
            <div
                className={styles.track}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
            >
                <div className={styles.fill} style={{ transform: `scaleX(${percent / 100})` }} />
            </div>
            <span className={styles.percent}>
                {percent}
                %
            </span>
        </div>
    );
}
