"use client";

import { useEffect, useRef } from "react";

/** Изменения идут подряд: сохраняется то, что накопилось к паузе. */
const SAVE_DELAY = 600;

/**
 * Откладывает сохранение до паузы. schedule добавляет изменение к ещё не отправленному,
 * flush отправляет всё сразу и ждёт ответа. Уход со страницы паузы не ждёт.
 */
export function useDelayedSave<T>(save: (value: T) => Promise<void>) {
    const pending = useRef<T | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    /** Последняя отправка: следующая ждёт её, чтобы изменения не поменялись местами. */
    const sending = useRef<Promise<void>>(Promise.resolve());
    const flush = () => {
        clearTimeout(timer.current);
        const value = pending.current;
        pending.current = null;
        if (value !== null) sending.current = sending.current.then(() => save(value));
        return sending.current;
    };
    const latest = useRef(flush);
    useEffect(() => {
        latest.current = flush;
    });
    useEffect(() => () => void latest.current(), []);

    const schedule = (merge: (value: T | null) => T) => {
        pending.current = merge(pending.current);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => void latest.current(), SAVE_DELAY);
    };
    return { schedule, flush };
}
