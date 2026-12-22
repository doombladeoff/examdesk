"use client";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { useState, useTransition } from "react";
import { Check, Link2, Send } from "lucide-react";
import { saveSharedTicketUrl } from "@/app/(pages)/admin/assign-tickets/actions";
import { getDriveFileId } from "@/lib/ticketPreview";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";
import styles from "./TicketLinks.module.css";

export function TicketLinksForm() {
    const { t } = useI18n();
    const [url, setUrl] = useState("");
    const [error, setError] = useState<MessageKey | null>(null);
    const [count, setCount] = useState<number | null>(null);
    const [pending, startTransition] = useTransition();

    function save(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);
        if (!getDriveFileId(url)) {
            setError("assign.links.sharedInvalid");
            return;
        }
        startTransition(async () => {
            try {
                const result = await saveSharedTicketUrl(url);
                if (!result.ok) {
                    setError(result.reason === "unauthorized"
                        ? "assign.links.denied"
                        : result.reason === "no_exam" ? "home.examNameRequired" : "assign.links.sharedInvalid");
                    return;
                }
                setCount(result.count);
            }
            catch {
                setError("assign.links.network");
            }
        });
    }

    return (
        <form className={`card ${styles.sharedForm}`} onSubmit={save}>
            <div className="field">
                <label htmlFor="shared-ticket-url">{t("assign.links.sharedLabel")}</label>
                <div className={styles.sharedInput}>
                    <Link2 size={18} aria-hidden />
                    <input
                        id="shared-ticket-url"
                        className="input"
                        type="url"
                        required
                        placeholder="https://drive.google.com/file/d/…/view"
                        value={url}
                        disabled={pending}
                        onChange={(event) => {
                            setUrl(event.target.value);
                            setCount(null);
                            setError(null);
                        }}
                    />
                </div>
                <Typography type="body" className={styles.sharedHint}>{t("assign.links.sharedHint")}</Typography>
            </div>
            <Button type="submit" variant="primary" disabled={pending || !url.trim() || count !== null} aria-busy={pending}>
                {pending ? <span className="spinner" aria-hidden /> : count !== null ? <Check size={16} aria-hidden /> : <Send size={16} aria-hidden />}
                {t(pending ? "assign.links.sending" : count !== null ? "common.saved" : "common.save")}
            </Button>
            {error && <Typography type="body" className="form-error" role="alert">{t(error)}</Typography>}
            {count !== null && <Typography type="body" className={styles.sharedHint} role="status">{t("assign.links.updatedStudents", { n: count })}</Typography>}
        </form>
    );
}
