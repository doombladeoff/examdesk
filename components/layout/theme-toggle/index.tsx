"use client";

import { Button } from "@/components/ui/actions/button";
import {
    useEffect,
    useState,
    useSyncExternalStore,
    type CSSProperties,
} from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";
import { cn } from "@/utils/styles/cn";
import styles from "./theme-toggle.module.css";

const subscribe = () => () => {};

const options: { value: string; label: MessageKey; Icon: typeof Sun }[] = [
    { value: "light", label: "shell.theme.light", Icon: Sun },
    { value: "dark", label: "shell.theme.dark", Icon: Moon },
];

export default function ThemeToggle() {
    const { t } = useI18n();
    const { resolvedTheme, setTheme } = useTheme();
    const mounted = useSyncExternalStore(
        subscribe,
        () => true,
        () => false,
    );
    const index = mounted
        ? options.findIndex(o => o.value === resolvedTheme)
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
            setVisual(v => ({ index, animate: v.index >= 0 })));
        return () => cancelAnimationFrame(frame);
    }, [index]);

    return (
        <div
            className={styles.toggle}
            role="group"
            aria-label={t("shell.theme.group")}
            data-animate={visual.animate ? "" : undefined}
            data-ready={visual.index >= 0 ? "" : undefined}
            style={{ "--i": Math.max(visual.index, 0) } as CSSProperties}
        >
            <span className={styles.indicator} aria-hidden />
            {options.map(({ value, label, Icon }, i) => {
                const active = i === index;

                return (
                    <Button
                        variant="ghost"
                        unstyled
                        key={value}
                        type="button"
                        className={cn(styles.button, i === visual.index && styles.active)}
                        onClick={() => setTheme(value)}
                        aria-label={t(label)}
                        aria-pressed={active}
                        title={t(label)}
                        disabled={!mounted}
                    >
                        <span className={styles.icon}>
                            <Icon size={18} aria-hidden />
                        </span>
                    </Button>
                );
            })}
        </div>
    );
}
