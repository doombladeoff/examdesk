"use client";

import { Button } from "@/components/ui/actions/button";
import { Typography } from "@/components/ui/typography";
import { AnimatePresence } from "motion/react";
import { CircleAlert, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import { Collapse } from "@/components/ui/motion/collapse";
import styles from "./alert.module.css";

type Props = {
    /** Короткий заголовок: что произошло. */
    title: string;
    /** Пояснение, если оно что-то добавляет. */
    children?: ReactNode;
    /** Вызывается после нажатия на крестик. */
    onClose?: () => void;
};

/**
 * Встроенное сообщение об ошибке: обычная панель с красным значком и крестиком справа.
 * Не модальное: по HIG alert прерывает работу, а здесь информация,
 * поэтому сообщение стоит в потоке страницы и не блокирует её.
 */
export function Alert({ title, children, onClose }: Props) {
    const { t } = useI18n();
    const [open, setOpen] = useState(true);

    const close = () => {
        setOpen(false);
        onClose?.();
    };

    return (
        <AnimatePresence initial={false}>
            {open && (
                <Collapse key="alert">
                    {/* Отступ внутри Collapse: он схлопывается вместе с блоком */}
                    <div className={styles.wrap}>
                        <div className={styles.alert} role="alert">
                            <span className={styles.icon} aria-hidden><CircleAlert size={22} /></span>

                            <div className={styles.body}>
                                <Typography type="body" className={styles.title}>{title}</Typography>
                                {children && <Typography type="body-sm" color="muted" className={styles.text}>{children}</Typography>}
                            </div>

                            <Button
                                variant="ghost"
                                unstyled
                                type="button"
                                className={styles.close}
                                onClick={close}
                                aria-label={t("common.closeMessage")}
                            >
                                <X size={18} aria-hidden />
                            </Button>
                        </div>
                    </div>
                </Collapse>
            )}
        </AnimatePresence>
    );
}
