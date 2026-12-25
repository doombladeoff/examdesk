"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { spring } from "@/utils/motion/motion";

// Движок анимаций подгружается отдельным чанком после гидратации:
// первый бандл содержит только лёгкое ядро (компоненты `m`).
const loadFeatures = () =>
    import("@/utils/motion/motion-features").then(mod => mod.default);

/**
 * strict: использование полного `motion.*` вместо `m.*` бросит ошибку,
 * поэтому никто случайно не вернёт полный бандл обратно.
 * reducedMotion="user": при «Уменьшить движение» остаются только fade-эффекты.
 */
export default function MotionProvider({ children }: { children: ReactNode }) {
    return (
        <LazyMotion features={loadFeatures} strict>
            <MotionConfig reducedMotion="user" transition={spring.default}>
                {children}
            </MotionConfig>
        </LazyMotion>
    );
}
