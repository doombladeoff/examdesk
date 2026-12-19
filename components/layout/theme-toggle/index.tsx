"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import { cn } from "@/utils/cn";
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
  const index = mounted
    ? options.findIndex((o) => o.value === resolvedTheme)
    : -1;

  /*
   * Положение индикатора обновляется кадром позже, чем тема. Причина:
   * disableTransitionOnChange (ThemeProvider) на один тик отключает все CSS-переходы,
   * и переход, запущенный в этот момент, не стартовал бы, индикатор прыгал бы.
   * animate включается только когда индикатор уже стоял: при загрузке страницы
   * он сразу встаёт под нужную тему, а не «заезжает» слева.
   */
  const [visual, setVisual] = useState({ index: -1, animate: false });
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setVisual((v) => ({ index, animate: v.index >= 0 })),
    );
    return () => cancelAnimationFrame(frame);
  }, [index]);

  return (
    <div
      className={styles.toggle}
      role="group"
      aria-label="Выбор темы оформления"
      data-animate={visual.animate ? "" : undefined}
      data-ready={visual.index >= 0 ? "" : undefined}
      style={{ "--i": Math.max(visual.index, 0) } as CSSProperties}
    >
      <span className={styles.indicator} aria-hidden />
      {options.map(({ value, label, Icon }, i) => {
        const active = i === index;

        return (
          <button
            key={value}
            type="button"
            className={cn(styles.button, i === visual.index && styles.active)}
            onClick={() => setTheme(value)}
            aria-label={label}
            aria-pressed={active}
            title={label}
            disabled={!mounted}
          >
            <span className={styles.icon}>
              <Icon size={18} aria-hidden />
            </span>
          </button>
        );
      })}
    </div>
  );
}
