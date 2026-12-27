"use client";

import type { ReactNode } from "react";
import { Collapse } from "@/components/ui/motion/collapse";
import { Typography } from "@/components/ui/typography";

/**
 * Контейнер role="alert" существует всегда, поэтому скринридеры
 * озвучивают сообщение в момент появления.
 */
export function FormError({ children }: { children?: ReactNode }) {
    return (
        <div role="alert" aria-live="polite">
            <Collapse open={Boolean(children)}>
                <Typography type="body" className="form-error">{children}</Typography>
            </Collapse>
        </div>
    );
}
