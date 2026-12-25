"use client";

import { Typography } from "@/components/ui/typography";
import Link from "next/link";
import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
    Check,
    ChevronRight,
    Clock,
    GraduationCap,
    Link2,
    Search,
    SearchX,
    Ticket,
    User,
    Users,
    UserX,
    X,
} from "lucide-react";
import { Avatar } from "@/components/ui/data/avatar";
import { Checkbox } from "@/components/ui/forms/checkbox";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { LocalTime } from "@/components/ui/data/local-time";
import { SearchInput } from "@/components/ui/forms/search-input";
import { useI18n } from "@/i18n/client";
import type { StudentListItem } from "@/types/student";
import { cn } from "@/utils/styles/cn";
import { matchesTokens, tokenize } from "@/utils/text/search";
import { SelectionBar } from "./selection-bar";
import { type RowStatus, useClearTicketLinks } from "./use-clear-ticket-links";
import styles from "./students-list.module.css";

/**
 * Список студентов: поиск, выбор строк и массовое удаление ссылок на билеты.
 * Строка ведёт на страницу студента, чекбокс слева выбирает её.
 */
export function StudentsList({ students }: { students: StudentListItem[] }) {
    const { t } = useI18n();
    const [query, setQuery] = useState("");
    // Ввод остаётся отзывчивым, даже если список большой
    const deferred = useDeferredValue(query);
    const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
    const { rows, run, start, reset } = useClearTicketLinks();
    const running = run?.phase === "running";

    const filtered = useMemo(() => {
        const tokens = tokenize(deferred);
        if (!tokens.length) return students;

        return students.filter(s =>
            matchesTokens(`${s.name} ${s.email} ${s.group}`, tokens));
    }, [students, deferred]);

    // Действуем только над тем, что сейчас видно: скрытые поиском строки не затрагиваются
    const selectedRows = useMemo(
        () => filtered.filter(s => selected.has(s.id)),
        [filtered, selected],
    );
    const withLink = selectedRows.filter(s => s.hasTicketUrl);

    // Любое действие с выбором убирает итог прошлого запуска
    const finished = run?.phase === "finished";
    const touchSelection = useCallback((next: (prev: ReadonlySet<string>) => Set<string>) => {
        if (finished) reset();
        setSelected(prev => next(prev));
    }, [finished, reset]);

    const toggle = useCallback((id: string, checked: boolean) =>
        touchSelection((prev) => {
            const next = new Set(prev);
            if (checked) next.add(id);
            else next.delete(id);
            return next;
        }), [touchSelection]);

    const allShown = filtered.length > 0 && selectedRows.length === filtered.length;
    const toggleAll = (checked: boolean) =>
        touchSelection((prev) => {
            const next = new Set(prev);
            for (const s of filtered) {
                if (checked) next.add(s.id);
                else next.delete(s.id);
            }
            return next;
        });

    const deleteLinks = async () => {
        const cleared = await start(withLink.map(s => s.id));
        // Успешные снимаем с выбора, неудачные остаются для повторной попытки
        setSelected((prev) => {
            const next = new Set(prev);
            for (const id of cleared) next.delete(id);
            return next;
        });
    };

    const withGroup = students.filter(s => s.group).length;
    const withTicket = students.filter(s => s.ticketNumber != null || s.hasTicketUrl).length;
    const searching = deferred.trim().length > 0;

    return (
        <div className={styles.contentStack}>
            <div className={styles.metrics}>
                <Metric icon={<Users />} label={t("students.summary.total")} value={students.length} />
                <Metric icon={<GraduationCap />} label={t("students.summary.withGroup")} value={withGroup} />
                <Metric icon={<Ticket />} label={t("students.summary.withTicket")} value={withTicket} />
            </div>
            <section className={cn(styles.panel, "fade-in")} aria-labelledby="students-list-title">
                <div className={styles.toolbar}>
                    <div className={styles.summary}>
                        <Typography type="h5" as="h2" id="students-list-title" className={styles.listTitle}>{t("students.listTitle")}</Typography>
                        {searching && (
                            <span className={styles.chip}>
                                <Search aria-hidden />
                                {" "}
                                {t("students.summary.found")}
                                {" "}
                                <b>{filtered.length}</b>
                            </span>
                        )}
                    </div>

                    <SearchInput
                        className={styles.search}
                        placeholder={t("students.search.placeholder")}
                        label={t("students.search.label")}
                        value={query}
                        onChange={setQuery}
                    />
                </div>

                <div className={styles.results}>
                    {students.length === 0
                        ? (
                                <EmptyState icon={Users} title={t("students.empty.title")}>
                                    {t("students.empty.text")}
                                </EmptyState>
                            )
                        : filtered.length === 0
                            ? (
                                    <EmptyState icon={SearchX} title={t("students.noResults.title")}>
                                        {t("students.noResults.text", { query: deferred.trim() })}
                                    </EmptyState>
                                )
                            : (
                                    <div>
                                        <div className={styles.mobileSelect}>
                                            <Checkbox
                                                checked={allShown}
                                                indeterminate={selectedRows.length > 0 && !allShown}
                                                onChange={toggleAll}
                                                disabled={running}
                                                label={searching
                                                    ? t("students.selectAll.found", { count: filtered.length })
                                                    : t("students.selectAll.all", { count: filtered.length })}
                                            />
                                            <span aria-hidden>
                                                {searching
                                                    ? t("students.selectAll.found", { count: filtered.length })
                                                    : t("students.selectAll.all", { count: filtered.length })}
                                            </span>
                                        </div>
                                        <table className={cn("table", styles.table)}>
                                            <colgroup>
                                                <col className={styles.colCheck} />
                                                <col className={styles.colName} />
                                                <col className={styles.colGroup} />
                                                <col className={styles.colTicket} />
                                                <col className={styles.colLogin} />
                                                <col className={styles.colGo} />
                                            </colgroup>
                                            <thead>
                                                <tr>
                                                    <th scope="col" className={styles.checkCell}>
                                                        <Checkbox
                                                            checked={allShown}
                                                            indeterminate={selectedRows.length > 0 && !allShown}
                                                            onChange={toggleAll}
                                                            disabled={running}
                                                            label={
                                                                searching
                                                                    ? t("students.selectAll.found", {
                                                                            count: filtered.length,
                                                                        })
                                                                    : t("students.selectAll.all", {
                                                                            count: filtered.length,
                                                                        })
                                                            }
                                                        />
                                                    </th>
                                                    <th scope="col">
                                                        <span className={cn("eyebrow", styles.th)}>
                                                            <User aria-hidden />
                                                            {" "}
                                                            {t("students.columns.student")}
                                                        </span>
                                                    </th>
                                                    <th scope="col">
                                                        <span className={cn("eyebrow", styles.th)}>
                                                            <GraduationCap aria-hidden />
                                                            {" "}
                                                            {t("students.columns.group")}
                                                        </span>
                                                    </th>
                                                    <th scope="col">
                                                        <span className={cn("eyebrow", styles.th)}>
                                                            <Ticket aria-hidden />
                                                            {" "}
                                                            {t("students.columns.ticket")}
                                                        </span>
                                                    </th>
                                                    <th scope="col">
                                                        <span className={cn("eyebrow", styles.th)}>
                                                            <Clock aria-hidden />
                                                            {" "}
                                                            {t("students.columns.lastLogin")}
                                                        </span>
                                                    </th>
                                                    <th scope="col">
                                                        <span className="sr-only">{t("students.columns.open")}</span>
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filtered.map(s => (
                                                    <StudentRow
                                                        key={s.id}
                                                        student={s}
                                                        selected={selected.has(s.id)}
                                                        locked={running}
                                                        status={rows[s.id]}
                                                        onToggle={toggle}
                                                    />
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                </div>
            </section>

            {(selectedRows.length > 0 || run) && (
                <SelectionBar
                    selected={selectedRows.length}
                    withLink={withLink.length}
                    run={run}
                    onClear={() => touchSelection(() => new Set())}
                    onDismissResult={reset}
                    onConfirmDelete={deleteLinks}
                />
            )}
        </div>
    );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
    return (
        <div className={styles.metric}>
            <span className={styles.metricIcon} aria-hidden>{icon}</span>
            <div>
                <Typography type="body-sm" color="muted" className={styles.metricLabel}>{label.replace(/:$/, "")}</Typography>
                <Typography type="body" className={styles.metricValue}>{value}</Typography>
            </div>
        </div>
    );
}

type RowProps = {
    student: StudentListItem;
    selected: boolean;
    /** Идёт удаление: выбор менять нельзя. */
    locked: boolean;
    status?: RowStatus;
    onToggle: (id: string, checked: boolean) => void;
};

/** memo: при выборе одной строки остальные не перерисовываются. */
const StudentRow = memo(function StudentRow({
    student: s,
    selected,
    locked,
    status,
    onToggle,
}: RowProps) {
    const { t } = useI18n();
    const name = s.name || s.email || t("students.noName");

    return (
        <tr className={styles.row} data-selected={selected ? "" : undefined}>
            <td className={styles.checkCell}>
                <Checkbox
                    checked={selected}
                    onChange={checked => onToggle(s.id, checked)}
                    disabled={locked}
                    label={t("students.selectRow", { name })}
                />
            </td>

            <td>
                <div className={styles.person}>
                    <Avatar size="sm" tone="soft" name={s.name} email={s.email} />

                    <div className={styles.personText}>
                        <Link
                            href={`/admin/students/${encodeURIComponent(s.id)}`}
                            className={styles.rowLink}
                            prefetch={false}
                        >
                            {name}
                        </Link>
                        {s.name && s.email && <span className={styles.email}>{s.email}</span>}
                    </div>
                </div>
            </td>

            <td>
                <span className={styles.mobileLabel}>{t("students.columns.group")}</span>
                {s.group
                    ? (
                            <span className="badge badge-ok">{s.group}</span>
                        )
                    : (
                            <span className={styles.muted}>—</span>
                        )}
            </td>

            <td>
                <span className={styles.mobileLabel}>{t("students.columns.ticket")}</span>
                {status ? <LinkStatus status={status} /> : <TicketCell student={s} />}
            </td>

            <td>
                <span className={styles.mobileLabel}>{t("students.columns.lastLogin")}</span>
                {s.lastLoginAt
                    ? (
                            <LocalTime iso={s.lastLoginAt} className={styles.time} />
                        )
                    : (
                            <span className={styles.never}>
                                <UserX aria-hidden />
                                {" "}
                                {t("students.never")}
                            </span>
                        )}
            </td>

            <td className={styles.go} aria-hidden>
                <ChevronRight />
            </td>
        </tr>
    );
});

/** Номер билета и отметка, что у студента есть ссылка на билет. */
function TicketCell({ student: s }: { student: StudentListItem }) {
    const { t } = useI18n();

    if (s.ticketNumber == null && !s.hasTicketUrl) {
        return <span className={styles.muted}>—</span>;
    }

    return (
        <span className={styles.ticket}>
            {s.ticketNumber != null
                ? (
                        <span className={styles.ticketNumber}>
                            №
                            {" "}
                            {s.ticketNumber}
                        </span>
                    )
                : (
                        <span className={styles.muted}>—</span>
                    )}
            {s.hasTicketUrl && (
                <span className={styles.linkMark} title={t("students.link.has")}>
                    <Link2 aria-hidden />
                    <span className="sr-only">{t("students.link.sr")}</span>
                </span>
            )}
        </span>
    );
}

/** Индикатор выполнения удаления ссылки у одного студента. */
function LinkStatus({ status }: { status: RowStatus }) {
    const { t } = useI18n();
    const { state } = status;
    const message = status.message ? t(status.message) : undefined;

    return (
        <span className={styles.status} data-state={state} title={message}>
            {state === "queued" && t("students.status.queued")}
            {state === "running" && (
                <>
                    <span className="spinner" aria-hidden />
                    {" "}
                    {t("students.status.running")}
                </>
            )}
            {state === "done" && (
                <>
                    <Check aria-hidden />
                    {" "}
                    {t("students.status.done")}
                </>
            )}
            {state === "error" && (
                <>
                    <X aria-hidden />
                    {" "}
                    <span className={styles.statusText}>{message}</span>
                </>
            )}
        </span>
    );
}
