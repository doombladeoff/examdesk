"use client";

import { useEffect } from "react";

/** Сколько окон открыто: страница прокручивается, когда закрыты все. */
let locks = 0;

/** Пока окно открыто, страница за ним не прокручивается и не сдвигается. */
export function useScrollLock(locked: boolean) {
    useEffect(() => {
        if (!locked) return;
        const { style, clientWidth } = document.documentElement;
        if (locks++ === 0) {
            // Место исчезнувшей полосы остаётся за ней, иначе страница станет шире и сдвинется
            if (window.innerWidth > clientWidth) style.scrollbarGutter = "stable";
            style.overflow = "hidden";
        }
        return () => {
            if (--locks === 0) {
                style.overflow = "";
                style.scrollbarGutter = "";
            }
        };
    }, [locked]);
}
