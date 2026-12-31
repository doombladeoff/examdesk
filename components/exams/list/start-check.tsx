"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, CircleDashed, Play, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { FormError } from "@/components/ui/forms/form-error";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { useI18n } from "@/i18n/client";
import { assignMissingTickets, checkExam } from "@/lib/actions/exams";
import type { Affected, ExamCheck } from "@/utils/exams/check-exam";
import styles from "./start-check.module.css";

type Props = {
    exam: { id: string; name: string };
    pending: boolean;
    failed: boolean;
    onClose: () => void;
    onStart: () => void;
};

/** Окно перед запуском. Замечания не запрещают начать: решает преподаватель. */
export function StartCheck({ exam, pending, failed, onClose, onStart }: Props) {
    const { t } = useI18n();
    const [check, setCheck] = useState<ExamCheck | "failed" | null>(null);

    const [assigning, setAssigning] = useState(false);
    const [error, setError] = useState("");
    const startRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        let live = true;
        checkExam(exam.id).then(result => live && setCheck(result), () => live && setCheck("failed"));
        return () => {
            live = false;
        };
    }, [exam.id]);

    const result = check === "failed" ? null : check;
    const names = ({ total, names: list }: Affected) => {
        const shown = list.filter(Boolean).join(", ") || t("home.check.count", { n: total });
        const rest = total - list.length;
        return rest > 0 ? `${shown} ${t("home.examMore", { n: rest })}` : shown;
    };
    const assign = async () => {
        setAssigning(true);
        setError("");
        try {
            const answer = await assignMissingTickets(exam.id);
            if (answer.ok) setCheck(answer.check);
            else if (answer.reason === "pdf") setError(t("home.check.pdfFailed"));
            else {
                const { group, students, tickets } = answer;
                setError(group === null
                    ? t("home.check.fewAll", { students, tickets })
                    : t("home.randomErrorGroup", { group: group || t("home.noGroup"), students, tickets }));
            }
        }
        catch { setError(t("home.check.assignFailed")); }
        finally {
            setAssigning(false);
            // Кнопка раздачи исчезла или была недоступна: фокус не должен потеряться
            requestAnimationFrame(() => startRef.current?.focus());
        }
    };
    const row = (title: string, problem: (check: ExamCheck) => string | false, fine: (check: ExamCheck) => string, action?: ReactNode) => {
        const text = result && problem(result);
        return (
            <Row key={title} title={title} tone={!result ? "wait" : text ? "warn" : "ok"} action={text && action}>
                {result ? text || fine(result) : t(check === "failed" ? "home.check.unknown" : "home.check.checking")}
            </Row>
        );
    };

    return (
        <Dialog open onClose={onClose} pending={pending || assigning} title={t("home.check.title")} description={exam.name}>
            <ul className={styles.rows} aria-busy={check === null}>
                {row(
                    t("home.check.email"),
                    c => c.withoutEmail.total > 0 && t("home.check.emailMissing", { names: names(c.withoutEmail) }),
                    () => t("home.check.emailOk"),
                )}
                {row(
                    t("home.examTicketsTitle"),
                    c => c.withoutTicket.total > 0 && t("home.check.ticketMissing", { names: names(c.withoutTicket) }),
                    () => t("home.examAllTickets"),
                    // Страницы чужого файла не посчитать, поэтому и раздать билеты нельзя
                    result?.pdf === "ok" && (
                        <Button variant="secondary" size="sm" className={styles.action} isPending={assigning} disabled={pending} onClick={assign}>
                            {!assigning && <Shuffle size={16} aria-hidden />}
                            {t("home.check.assign")}
                        </Button>
                    ),
                )}
                {row(
                    t("home.check.repeats"),
                    c => c.repeated.length > 0 && t("home.check.repeated", { tickets: c.repeated.join(", ") }),
                    () => t("home.check.repeatsOk"),
                )}
                {row(
                    t("home.examTickets"),
                    c => c.pdf === "failed"
                        ? t("home.check.pdfFailed")
                        : c.pdf === "external"
                            ? t("home.check.pdfExternal")
                            : c.beyondPages.total > 0 && t("home.check.pdfShort", { n: c.pages ?? 0, names: names(c.beyondPages) }),
                    c => t("home.check.pdfOk", { n: c.pages ?? 0 }),
                )}
            </ul>
            <FormError>{error || (failed && t("home.examError"))}</FormError>
            <DialogActions>
                <Button variant="tertiary" disabled={pending || assigning} onClick={onClose}>{t("common.cancel")}</Button>
                <Button ref={startRef} variant="primary" data-autofocus disabled={assigning} isPending={pending} onClick={onStart}>
                    {!pending && <Play size={16} aria-hidden />}
                    {t("home.startExam")}
                </Button>
            </DialogActions>
        </Dialog>
    );
}

const ICONS = { ok: CircleCheck, warn: CircleAlert, wait: CircleDashed };

function Row({ title, tone, action, children }: { title: string; tone: keyof typeof ICONS; action?: ReactNode; children: ReactNode }) {
    const Icon = ICONS[tone];
    return (
        <li className={styles.row} data-tone={tone}>
            <Icon className={styles.icon} aria-hidden />
            <div className={styles.text}>
                <span className={styles.title}>{title}</span>
                <span className={styles.note}>{children}</span>
                {action}
            </div>
        </li>
    );
}
