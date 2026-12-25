"use client";

import { useEffect } from "react";
import { useSpring, useTransform } from "motion/react";
import * as m from "motion/react-m";

/** Число плавно «докручивается» до нового значения (пружина без перелёта). */
export function AnimatedNumber({ value }: { value: number }) {
    const animated = useSpring(value, { stiffness: 260, damping: 34 });
    const text = useTransform(animated, v => String(Math.round(v)));

    useEffect(() => {
        animated.set(value);
    }, [animated, value]);

    return <m.span>{text}</m.span>;
}
