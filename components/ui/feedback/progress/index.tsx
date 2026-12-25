"use client";

import * as m from "motion/react-m";
import { percentOf } from "@/utils/math/math";
import { spring } from "@/utils/motion/motion";
import { AnimatedNumber } from "@/components/ui/data/animated-number";
import styles from "./progress.module.css";
import MotionProvider from "@/components/layout/providers/motion-provider";

export function Progress({ done, total }: { done: number; total: number }) {
    const percent = percentOf(done, total);

    return (
        <MotionProvider>
            <div className={styles.wrap}>
                <div
                    className={styles.track}
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                >
                    <m.div
                        className={styles.fill}
                        initial={false}
                        animate={{ scaleX: percent / 100 }}
                        transition={spring.default}
                    />
                </div>
                <span className={styles.percent}>
                    <AnimatedNumber value={percent} />
                    %
                </span>
            </div>
        </MotionProvider>
    );
}
