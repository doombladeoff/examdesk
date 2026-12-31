"use client";

import { useEffect, useState } from "react";
import { Square } from "lucide-react";
import { pollLeavesNow } from "@/components/tracking/leave-store";
import { ConfirmDialog } from "@/components/ui/overlay/confirm-dialog";
import { useI18n } from "@/i18n/client";
import { countOpenedTickets } from "@/lib/actions/exam-activity";
import { setExamStatus } from "@/lib/actions/exams";

type Props = { exam: { id: string; name: string }; open: boolean; onClose: () => void };

/** Вопрос перед завершением: студенты сразу теряют доступ к билетам. */
export function FinishExam({ exam: { id, name }, open, onClose }: Props) {
    const { t } = useI18n();
    const [progress, setProgress] = useState<{ opened: number; total: number } | "failed" | null>(null);

    useEffect(() => {
        if (!open) return;
        let live = true;
        countOpenedTickets(id).then(result => live && setProgress(result), () => live && setProgress("failed"));
        return () => {
            live = false;
            // В следующий раз число посчитается заново
            setProgress(null);
        };
    }, [id, open]);

    return (
        <ConfirmDialog
            open={open}
            warning
            onClose={onClose}
            icon={Square}
            label={t("home.finishExam")}
            title={t("home.finish.title")}
            description={(
                <>
                    {t("home.finish.description", { name })}
                    <br />
                    <span role="status">
                        {progress === null
                            ? t("home.finish.counting")
                            : progress === "failed" ? t("home.finish.unknown") : t("home.finish.opened", progress)}
                    </span>
                </>
            )}
            error={t("home.examError")}
            action={async () => {
                await setExamStatus(id, false);
                pollLeavesNow();
            }}
        />
    );
}
