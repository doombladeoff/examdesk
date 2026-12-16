"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import styles from "./theme-toggle.module.css";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = resolvedTheme === "dark";

  return (
    <div
      className={styles.toggle}
      data-theme={mounted && isDark ? "dark" : "light"}
      role="group"
      aria-label="Выбор темы оформления"
    >
      <span className={styles.indicator} aria-hidden="true" />

      <button
        type="button"
        className={`${styles.button} ${
          mounted && !isDark ? styles.active : ""
        }`}
        onClick={() => setTheme("light")}
        aria-label="Светлая тема"
        aria-pressed={mounted ? !isDark : undefined}
        title="Светлая тема"
        disabled={!mounted}
      >
        <Sun size={18} strokeWidth={2} />
      </button>

      <button
        type="button"
        className={`${styles.button} ${mounted && isDark ? styles.active : ""}`}
        onClick={() => setTheme("dark")}
        aria-label="Тёмная тема"
        aria-pressed={mounted ? isDark : undefined}
        title="Тёмная тема"
        disabled={!mounted}
      >
        <Moon size={18} strokeWidth={2} />
      </button>
    </div>
  );
}
