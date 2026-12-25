"use client";

import * as m from "motion/react-m";
import type { ReactNode } from "react";
import { collapse } from "@/utils/motion/motion";
import MotionProvider from "@/components/layout/providers/motion-provider";

/** Плавно раскрывает и скрывает содержимое. Используется внутри AnimatePresence. */
export function Collapse({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <MotionProvider>
            <m.div className={className} style={{ overflow: "hidden" }} {...collapse}>
                {children}
            </m.div>
        </MotionProvider>
    );
}
