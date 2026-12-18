"use client";

import { AnimatePresence } from "motion/react";
import type { ReactNode } from "react";
import { Collapse } from "../collapse";

/**
 * Контейнер role="alert" существует всегда, поэтому скринридеры
 * озвучивают сообщение в момент появления.
 */
export function FormError({ children }: { children?: ReactNode }) {
  return (
    <div role="alert" aria-live="polite">
      <AnimatePresence initial={false}>
        {children ? (
          <Collapse key="error">
            <p className="form-error">{children}</p>
          </Collapse>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
