"use client";

import * as m from "motion/react-m";
import type { ReactNode } from "react";
import { collapse } from "@/utils/motion";

/** Плавно раскрывает и скрывает содержимое. Используется внутри AnimatePresence. */
export function Collapse({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <m.div className={className} style={{ overflow: "hidden" }} {...collapse}>
      {children}
    </m.div>
  );
}
