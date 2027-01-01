"use client";

import Link from "next/link";
import { useId, useState, useTransition, type FormEvent } from "react";
import { Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { LocalTime } from "@/components/ui/data/local-time";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { FormError } from "@/components/ui/forms/form-error";
import { PageHeader } from "@/components/ui/layout/page-header";
import { ConfirmAction } from "@/components/ui/overlay/confirm-action";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { useI18n } from "@/i18n/client";
import { addTrustedEmail, removeTrustedEmail, type AddTrustedEmailError } from "@/lib/actions/trusted-emails";
import type { TrustedEmail } from "@/types/trusted-email";
import { domainOf, isDomain } from "@/utils/access/trusted-address";
import { MAX_EMAIL } from "@/utils/validation/exam-validation";
import styles from "./trusted-emails.module.css";

/** Почты и домены, с которыми можно войти, хотя это не @nure.ua. */
export function TrustedEmails({ emails }: { emails: TrustedEmail[] }) {
    const { t } = useI18n();
    const addresses = new Set(emails.map(item => item.address));

    return (
        <>
            <PageHeader title={t("access.title")} hint={t("access.hint")} action={<AddTrustedEmail />} />
            <div className={styles.panel}>
                {emails.length
                    ? (
                            <ul className={styles.list}>
                                {emails.map(item => <AddressRow key={item.address} item={item} covered={!isDomain(item.address) && addresses.has(domainOf(item.address))} />)}
                            </ul>
                        )
                    : <EmptyState icon={ShieldCheck} title={t("access.empty")}>{t("access.emptyHint")}</EmptyState>}
            </div>
        </>
    );
}

/** covered: домен этой почты тоже разрешён, и без неё человек всё равно войдёт. */
function AddressRow({ item: { address, addedAt, addedBy, person }, covered }: { item: TrustedEmail; covered: boolean }) {
    const { t } = useI18n();
    const domain = isDomain(address);

    return (
        <li className={styles.row}>
            <div className={styles.text}>
                <span className={styles.email}>{address}</span>
                {domain && <span className={styles.note}>{t("access.domain")}</span>}
                {person && (
                    <Link className={styles.person} href={`/admin/${person.isTeacher ? "teachers" : "students"}/${encodeURIComponent(person.id)}`} prefetch={false}>
                        {person.name || t("access.profile")}
                    </Link>
                )}
            </div>
            <span className={styles.added}>
                {addedBy && <span>{t("access.addedBy", { name: addedBy })}</span>}
                {addedAt && <LocalTime iso={addedAt} />}
            </span>
            <ConfirmAction
                icon={Trash2}
                danger
                className={styles.delete}
                label={t("access.remove")}
                subject={address}
                title={t("access.removeTitle", { address })}
                description={t(domain ? "access.removeDomainText" : covered ? "access.removeCoveredText" : "access.removeText")}
                error={t("access.removeError")}
                action={() => removeTrustedEmail(address)}
            />
        </li>
    );
}

/** Кнопка и окно для новой почты или домена. */
function AddTrustedEmail() {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);

    return (
        <>
            <Button variant="primary" onClick={() => setOpen(true)}>
                <Plus size={16} aria-hidden />
                {t("access.add")}
            </Button>
            <Dialog open={open} onClose={() => setOpen(false)} pending={pending} title={t("access.addTitle")} description={t("access.addText")}>
                {open && <AddForm onPending={setPending} onClose={() => setOpen(false)} />}
            </Dialog>
        </>
    );
}

function AddForm({ onPending, onClose }: { onPending: (pending: boolean) => void; onClose: () => void }) {
    const { t } = useI18n();
    const id = useId();
    const [address, setAddress] = useState("");
    const [error, setError] = useState<AddTrustedEmailError | "failed" | null>(null);
    const [pending, startTransition] = useTransition();

    const submit = (event: FormEvent) => {
        event.preventDefault();
        startTransition(async () => {
            onPending(true);
            try {
                const problem = await addTrustedEmail(address);
                if (problem) setError(problem);
                else onClose();
            }
            catch { setError("failed"); }
            finally { onPending(false); }
        });
    };

    return (
        <form className={styles.form} onSubmit={submit} noValidate>
            <div className={styles.field}>
                <label className="field" htmlFor={id}>{t("access.address")}</label>
                <input
                    id={id}
                    className="input"
                    data-autofocus
                    type="text"
                    inputMode="email"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="name@gmail.com, @khnu.ua"
                    value={address}
                    maxLength={MAX_EMAIL}
                    readOnly={pending} // не disabled: с ним поле теряет фокус и ошибку нечем исправить
                    aria-invalid={error !== null || undefined}
                    aria-describedby={`${id}-error`}
                    onChange={(e) => {
                        setAddress(e.target.value);
                        setError(null);
                    }}
                />
                <div id={`${id}-error`}><FormError>{error && t(`access.errors.${error}`)}</FormError></div>
            </div>
            <DialogActions>
                <Button variant="tertiary" disabled={pending} onClick={onClose}>{t("common.cancel")}</Button>
                <Button type="submit" variant="primary" isPending={pending}>{t("access.allow")}</Button>
            </DialogActions>
        </form>
    );
}
