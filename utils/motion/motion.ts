import type { Transition } from "motion/react";

/**
 * Пружины без перелёта (bounce: 0) — как в системных анимациях Apple.
 * Для появления элементов используем fade (opacity), без сдвигов:
 * на SSR-контенте это делает CSS-класс .fade-in (см. globals.css),
 * motion нужен там, где анимация зависит от состояния на клиенте.
 */
export const spring = {
    /** Перемещение индикаторов, прогресс. */
    default: { type: "spring", duration: 0.45, bounce: 0 },
    /** Мелкие элементы: нажатия, раскрытие. */
    snappy: { type: "spring", duration: 0.3, bounce: 0 },
} as const satisfies Record<string, Transition>;

/** Блок, который появляется на клиенте после действия пользователя. */
export const fadeIn = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.25, ease: "easeOut" },
} as const;

/** Раскрытие блока по высоте (для AnimatePresence). */
export const collapse = {
    initial: { height: 0, opacity: 0 },
    animate: { height: "auto", opacity: 1 },
    exit: { height: 0, opacity: 0 },
    transition: spring.snappy,
} as const;

/** Смена короткой подписи: кросс-фейд. */
export const swap = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.15 },
} as const;
