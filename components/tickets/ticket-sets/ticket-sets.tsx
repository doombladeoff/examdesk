"use client";

import { useId, useState, useTransition } from "react";
import { ArrowUpRight, FileText, Pencil, Plus, Save, Ticket, Trash2 } from "lucide-react";
import { ActionBar } from "@/components/ui/actions/action-bar";
import { Button } from "@/components/ui/actions/button";
import { Checkbox } from "@/components/ui/forms/checkbox";
import { ConfirmAction } from "@/components/ui/overlay/confirm-action";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { FormError } from "@/components/ui/forms/form-error";
import { PageHeader } from "@/components/ui/layout/page-header";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { deleteTicketSets, saveTicketSet } from "@/lib/actions/ticket-sets";
import { getDriveFileId } from "@/lib/tickets/ticket-link";
import type { TicketSet } from "@/lib/tickets/ticket-sets";
import { MAX_EXAM_NAME, isTicketLink, isValidName } from "@/utils/validation/exam-validation";
import styles from "./ticket-sets.module.css";

/** Где лежит файл: сам адрес длинный и ничего не говорит, он остаётся в подсказке. */
function linkSource(url: string) {
    if (getDriveFileId(url)) return "Google Drive";
    return URL.canParse(url) ? new URL(url).hostname : url;
}

/** Наборы билетов: создание, правка, удаление по одному и сразу нескольких. */
export function TicketSets({ sets }: { sets: TicketSet[] }) {
    const { t } = useI18n();
    /** Что открыто в окне: набор, "new" или ничего. */
    const [editing, setEditing] = useState<TicketSet | "new" | null>(null);
    const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
    // Удалённые наборы сами выпадают из выбора
    const chosen = sets.filter(set => selected.has(set.id));

    const toggle = (id: string, checked: boolean) => setSelected((prev) => {
        const next = new Set(prev);
        if (checked) next.add(id);
        else next.delete(id);
        return next;
    });
    const clear = () => setSelected(new Set());

    const create = (
        <Button variant="primary" onClick={() => setEditing("new")}>
            <Plus size={16} aria-hidden />
            {t("ticketSets.create")}
        </Button>
    );

    return (
        <>
            <PageHeader title={t("ticketSets.title")} hint={t("ticketSets.hint")} action={sets.length > 0 && create} />
            {sets.length
                ? (
                        <section className={styles.panel} aria-label={t("ticketSets.title")}>
                            <div className={styles.selectAll}>
                                <Checkbox
                                    checked={chosen.length === sets.length}
                                    indeterminate={chosen.length > 0 && chosen.length < sets.length}
                                    onChange={checked => setSelected(new Set(checked ? sets.map(set => set.id) : []))}
                                    label={t("ticketSets.selectAll", { n: sets.length })}
                                    showLabel
                                />
                            </div>
                            <ul className={styles.list}>
                                {sets.map(set => (
                                    <SetRow
                                        key={set.id}
                                        set={set}
                                        selected={selected.has(set.id)}
                                        onToggle={checked => toggle(set.id, checked)}
                                        onEdit={() => setEditing(set)}
                                    />
                                ))}
                            </ul>
                        </section>
                    )
                : (
                        <div className="card">
                            <EmptyState icon={Ticket} title={t("ticketSets.empty")} action={create}>{t("ticketSets.emptyHint")}</EmptyState>
                        </div>
                    )}
            {chosen.length > 0 && (
                <ActionBar label={t("ticketSets.barLabel")} info={t("ticketSets.selected", { n: chosen.length })}>
                    <Button variant="secondary" onClick={clear}>{t("ticketSets.clear")}</Button>
                    <ConfirmAction
                        icon={Trash2}
                        danger
                        showLabel
                        label={t("ticketSets.deleteSelected")}
                        title={t("ticketSets.deleteSelectedTitle", { n: chosen.length })}
                        description={t("ticketSets.deleteHint")}
                        error={t("ticketSets.deleteError")}
                        action={() => deleteTicketSets(chosen.map(set => set.id))}
                    />
                </ActionBar>
            )}
            <SetDialog editing={editing} onClose={() => setEditing(null)} />
        </>
    );
}

function SetRow({ set, selected, onToggle, onEdit }: {
    set: TicketSet;
    selected: boolean;
    onToggle: (checked: boolean) => void;
    onEdit: () => void;
}) {
    const { t } = useI18n();
    const source = linkSource(set.url);

    return (
        <li className={styles.row} data-selected={selected || undefined}>
            <Checkbox checked={selected} onChange={onToggle} label={t("ticketSets.select", { name: set.name })} />
            <div className={styles.text}>
                <div className={styles.head}>
                    <Typography type="h5" as="h2" className={styles.name}>{set.name}</Typography>
                    <StatusPill tone={set.tickets ? "neutral" : "danger"}>
                        {set.tickets ? t("ticketSets.count", { n: set.tickets }) : t("ticketSets.unreadable")}
                    </StatusPill>
                </div>
                <a className={styles.link} href={set.url} title={set.url} aria-label={`${source}: ${set.name}`} target="_blank" rel="noreferrer">
                    <FileText size={16} aria-hidden />
                    <span>{source}</span>
                    <ArrowUpRight className={styles.arrow} size={16} aria-hidden />
                </a>
                {!set.tickets && <Typography type="body-sm" color="muted">{t("ticketSets.unreadableHint")}</Typography>}
            </div>
            <div className={styles.actions}>
                <Button
                    variant="ghost"
                    isIconOnly
                    aria-label={`${t("ticketSets.edit")}: ${set.name}`}
                    title={t("ticketSets.edit")}
                    onClick={onEdit}
                >
                    <Pencil size={18} aria-hidden />
                </Button>
                <ConfirmAction
                    icon={Trash2}
                    danger
                    className={styles.delete}
                    label={t("ticketSets.delete")}
                    subject={set.name}
                    title={t("ticketSets.deleteTitle", { name: set.name })}
                    description={t("ticketSets.deleteHint")}
                    error={t("ticketSets.deleteError")}
                    action={() => deleteTicketSets([set.id])}
                />
            </div>
        </li>
    );
}

function SetDialog({ editing, onClose }: { editing: TicketSet | "new" | null; onClose: () => void }) {
    const { t } = useI18n();
    const [pending, setPending] = useState(false);
    // Окно закрывается с анимацией: до её конца показываем то, что в нём было
    const [shown, setShown] = useState(editing);
    if (editing && editing !== shown) setShown(editing);

    return (
        <Dialog
            open={editing !== null}
            onClose={onClose}
            pending={pending}
            title={t(shown === "new" || !shown ? "ticketSets.createTitle" : "ticketSets.edit")}
            description={t("ticketSets.dialogHint")}
        >
            {editing && (
                <SetForm
                    key={editing === "new" ? "new" : editing.id}
                    set={editing === "new" ? null : editing}
                    onPending={setPending}
                    onClose={onClose}
                />
            )}
        </Dialog>
    );
}

function SetForm({ set, onPending, onClose }: { set: TicketSet | null; onPending: (pending: boolean) => void; onClose: () => void }) {
    const { t } = useI18n();
    const id = useId();
    const [name, setName] = useState(set?.name ?? "");
    const [url, setUrl] = useState(set?.url ?? "");
    const [errors, setErrors] = useState<{ name?: boolean; url?: boolean; save?: boolean }>({});
    const [pending, startTransition] = useTransition();

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        const next = { name: !isValidName(name), url: !isTicketLink(url) };
        setErrors(next);
        if (next.name || next.url) return;
        startTransition(async () => {
            onPending(true);
            try {
                await saveTicketSet(set?.id ?? null, name, url);
                onClose();
            }
            catch { setErrors({ save: true }); }
            finally { onPending(false); }
        });
    };

    return (
        <form className={styles.form} onSubmit={submit} noValidate>
            <div className={styles.field}>
                <label className="field" htmlFor={`${id}-name`}>{t("ticketSets.name")}</label>
                <input
                    id={`${id}-name`}
                    className="input"
                    data-autofocus
                    placeholder={t("ticketSets.namePlaceholder")}
                    value={name}
                    maxLength={MAX_EXAM_NAME}
                    disabled={pending}
                    aria-invalid={errors.name || undefined}
                    aria-describedby={`${id}-name-error`}
                    onChange={(e) => {
                        setName(e.target.value);
                        setErrors(prev => ({ ...prev, name: false }));
                    }}
                />
                <div id={`${id}-name-error`}><FormError>{errors.name && t("ticketSets.errorName")}</FormError></div>
            </div>
            <div className={styles.field}>
                <label className="field" htmlFor={`${id}-url`}>{t("ticketSets.url")}</label>
                <input
                    id={`${id}-url`}
                    className="input"
                    type="url"
                    inputMode="url"
                    placeholder="https://drive.google.com/file/d/…"
                    value={url}
                    disabled={pending}
                    aria-invalid={errors.url || undefined}
                    aria-describedby={`${id}-url-error`}
                    onChange={(e) => {
                        setUrl(e.target.value);
                        setErrors(prev => ({ ...prev, url: false }));
                    }}
                />
                <div id={`${id}-url-error`}><FormError>{errors.url && t("ticketSets.errorUrl")}</FormError></div>
            </div>
            <FormError>{errors.save && t("ticketSets.saveError")}</FormError>
            <DialogActions>
                <Button variant="tertiary" disabled={pending} onClick={onClose}>{t("common.cancel")}</Button>
                <Button type="submit" variant="primary" isPending={pending}>
                    {!pending && <Save size={16} aria-hidden />}
                    {t(set ? "common.save" : "ticketSets.create")}
                </Button>
            </DialogActions>
        </form>
    );
}
