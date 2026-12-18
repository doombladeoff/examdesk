"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { LayoutGroup } from "motion/react";
import * as m from "motion/react-m";
import { Sun, Moon } from "lucide-react";
import { cn } from "@/utils/cn";
import { spring } from "@/utils/motion";
import styles from "./theme-toggle.module.css";

const subscribe = () => () => {};

const options = [
  { value: "light", label: "Светлая тема", Icon: Sun },
  { value: "dark", label: "Тёмная тема", Icon: Moon },
];

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return (
    <LayoutGroup id="theme-toggle">
      <div
        className={styles.toggle}
        role="group"
        aria-label="Выбор темы оформления"
      >
        {options.map(({ value, label, Icon }) => {
          const active = mounted && resolvedTheme === value;

          return (
            <m.button
              key={value}
              type="button"
              className={cn(styles.button, active && styles.active)}
              onClick={() => setTheme(value)}
              whileTap={{ scale: 0.9 }}
              transition={spring.snappy}
              aria-label={label}
              aria-pressed={active}
              title={label}
              disabled={!mounted}
            >
              {active && (
                <m.span
                  layoutId="theme-indicator"
                  className={styles.indicator}
                  transition={spring.snappy}
                  aria-hidden
                />
              )}
              <m.span
                className={styles.icon}
                animate={{ scale: active ? 1.1 : 0.9 }}
                transition={spring.snappy}
              >
                <Icon size={18} aria-hidden />
              </m.span>
            </m.button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
