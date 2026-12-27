"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { FormError } from "@/components/ui/forms/form-error";
import { useI18n } from "@/i18n/client";
import { TICKET_PREVIEW_HEADER } from "@/lib/tickets/constants";
import styles from "./student-profile.module.css";

type Props = { uid: string; examId: string; examName: string };

/** Открывает администратору билет студента: одну страницу PDF в новой вкладке. */
export function OpenExamTicket({ uid, examId, examName }: Props) {
    const { t } = useI18n();
    const [pending, setPending] = useState(false);
    const [failed, setFailed] = useState(false);

    const open = async () => {
        // Вкладка открывается сразу: после ожидания ответа браузер её заблокирует
        const tab = window.open("", "_blank");
        if (!tab) {
            setFailed(true);
            return;
        }
        tab.opener = null;
        setPending(true);
        setFailed(false);
        try {
            const res = await fetch(`/api/ticket-pdf?${new URLSearchParams({ uid, examId })}`, {
                headers: { [TICKET_PREVIEW_HEADER]: "1" },
                cache: "no-store",
            });
            if (!res.ok) throw new Error();
            // Не отзываем: иначе вкладка с билетом не переживёт обновления
            const url = URL.createObjectURL(await res.blob());
            tab.location.replace(url);
        }
        catch {
            tab.close();
            setFailed(true);
        }
        finally { setPending(false); }
    };

    return (
        <>
            {failed && <div className={styles.examError}><FormError>{t("profile.preview.ticketError")}</FormError></div>}
            <Button variant="secondary" disabled={pending} aria-busy={pending} aria-label={`${t("profile.ticket.open")}: ${examName}`} onClick={open}>
                <ExternalLink size={16} aria-hidden />
                {t("profile.ticket.open")}
            </Button>
        </>
    );
}
