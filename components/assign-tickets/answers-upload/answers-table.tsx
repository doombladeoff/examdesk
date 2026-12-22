import type { Answer, Status } from "@/types/answer";
import { cn } from "@/utils/cn";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";
import { STATUS_ICON, badgeClass } from "@/utils/status";
import styles from "./answers-upload.module.css";

type Row = { a: Answer; i: number };

type Props = {
    rows: Row[];
    statuses: Record<number, Status>;
};

const COLUMNS: MessageKey[] = [
    "assign.answers.colName",
    "assign.answers.colEmail",
    "assign.answers.colGroup",
    "assign.answers.colChoice",
    "assign.answers.colNumber",
    "assign.answers.colStatus",
];

export function AnswersTable({ rows, statuses }: Props) {
    const { t } = useI18n();

    return (
        <div className={cn("table-wrap", styles.tableWrap)}>
            <table className={cn("table table-sticky", styles.table)}>
                <thead>
                    <tr>
                        {COLUMNS.map(title => (
                            <th key={title} scope="col">
                                {t(title)}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map(({ a, i }) => {
                        const state = statuses[i]?.state ?? "pending";
                        const msg = statuses[i]?.msg;
                        const Icon = STATUS_ICON[state];

                        return (
                            <tr key={i}>
                                <td>{a.name || "—"}</td>
                                <td>{a.email || "—"}</td>
                                <td>{a.group || "—"}</td>
                                <td>{a.choice || "—"}</td>
                                <td>{a.ticketNumber ?? "—"}</td>
                                <td>
                                    <span className={badgeClass(state)}>
                                        <Icon aria-hidden />
                                        {t(`assign.status.${state}`)}
                                        {msg
                                            ? `: ${msg === "missing_fields" ? t("assign.answers.skipReason") : msg}`
                                            : ""}
                                    </span>
                                </td>
                            </tr>
                        );
                    })}
                    {!rows.length && (
                        <tr>
                            <td colSpan={COLUMNS.length} className={styles.empty}>
                                {t("assign.answers.empty")}
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}
