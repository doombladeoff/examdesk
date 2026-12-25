"use client";

import { Typography } from "@/components/ui/typography";
import { AnimatePresence } from "motion/react";
import type { ReactNode } from "react";
import { Collapse } from "@/components/ui/motion/collapse";

/**
 * Контейнер role="alert" существует всегда, поэтому скринридеры
 * озвучивают сообщение в момент появления.
 */
export function FormError({ children }: { children?: ReactNode }) {
    return (
        <div role="alert" aria-live="polite">
            <AnimatePresence initial={false}>
                {children
                    ? (
                            <Collapse key="error">
                                <Typography type="body" className="form-error">{children}</Typography>
                            </Collapse>
                        )
                    : null}
            </AnimatePresence>
        </div>
    );
}
