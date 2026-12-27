"use client";

import { memo } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import type { Answer } from "@/types/answer";
import type { StudentRowError } from "@/utils/validation/exam-validation";
import styles from "./exam-form.module.css";

type Props = {
    index: number;
    student: Answer;
    disabled: boolean;
    /** Строка из группы: меняется только билет. */
    locked: boolean;
    /** Такой же билет есть у другого студента. */
    repeated: boolean;
    invalid?: StudentRowError["reason"];
    onChange: (index: number, patch: Partial<Answer>) => void;
    onRemove: (index: number) => void;
};

/** Строка списка студентов. memo: в списке сотни строк, а меняется одна. */
export const StudentFields = memo(function StudentFields({ index, student, disabled, locked, repeated, invalid, onChange, onRemove }: Props) {
    const { t } = useI18n();
    const emailInvalid = invalid === "email" || invalid === "duplicate";

    return (
        <tr data-locked={locked || undefined}>
            <td className={styles.rowNumber}>{index + 1}</td>
            <td className={styles.cellName}>
                <input
                    className="input"
                    aria-label={t("home.studentName")}
                    placeholder={t("home.studentNamePlaceholder")}
                    value={student.name}
                    readOnly={locked}
                    disabled={disabled}
                    aria-invalid={invalid === "name" || undefined}
                    onChange={e => onChange(index, { name: e.target.value })}
                />
            </td>
            <td className={styles.cellEmail}>
                <input
                    className="input"
                    type="email"
                    aria-label={t("home.studentEmail")}
                    placeholder="student@example.com"
                    value={student.email}
                    readOnly={locked}
                    disabled={disabled}
                    aria-invalid={emailInvalid || undefined}
                    onChange={e => onChange(index, { email: e.target.value })}
                />
            </td>
            <td className={styles.cellGroup}>
                <input
                    className="input"
                    aria-label={t("home.studentGroup")}
                    placeholder={t("home.studentGroup")}
                    title={student.group || undefined}
                    value={student.group}
                    readOnly={locked}
                    maxLength={100}
                    disabled={disabled}
                    onChange={e => onChange(index, { group: e.target.value })}
                />
            </td>
            <td className={styles.cellTicket}>
                <input
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    aria-label={t("home.studentTicket")}
                    placeholder="№"
                    value={student.ticketNumber ?? ""}
                    disabled={disabled}
                    data-repeated={repeated || undefined}
                    title={repeated ? t("home.ticketRepeated") : undefined}
                    aria-invalid={invalid === "ticket" || undefined}
                    onChange={e => onChange(index, { ticketNumber: e.target.value ? Number(e.target.value) : null })}
                />
            </td>
            <td className={styles.cellRemove}>
                <Button
                    variant="ghost"
                    isIconOnly
                    disabled={disabled}
                    aria-label={t("home.removeStudent", { n: index + 1 })}
                    title={t("home.removeStudent", { n: index + 1 })}
                    onClick={() => onRemove(index)}
                >
                    <X size={18} aria-hidden />
                </Button>
            </td>
        </tr>
    );
});
