"use client";

import { useState } from "react";
import { Pencil, SearchX, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { ActionMenu } from "@/components/ui/overlay/action-menu";
import { ConfirmDialog } from "@/components/ui/overlay/confirm-dialog";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { useI18n } from "@/i18n/client";
import { deleteGroup } from "@/lib/actions/groups";
import type { StudentGroup } from "@/types/group";
import { keepHyphens } from "@/utils/text/keep-hyphens";
import { matchesTokens, tokenize } from "@/utils/text/search";
import { EditGroup } from "./edit-group";
import { GroupMembers } from "./group-members";
import styles from "./groups.module.css";

/** Загруженные группы карточками. Нажатие открывает список участников. */
export function GroupsGrid({ groups, query }: { groups: StudentGroup[]; query: string }) {
    const { t } = useI18n();
    const tokens = tokenize(query);
    const shown = groups.filter(group => matchesTokens(group.name, tokens));

    if (!shown.length) {
        return (
            <div className="card">
                {groups.length
                    ? <EmptyState icon={SearchX} title={t("students.noResults.title")}>{t("students.noResults.text", { query: query.trim() })}</EmptyState>
                    : <EmptyState icon={Users} title={t("students.groups.empty")}>{t("students.groups.emptyHint")}</EmptyState>}
            </div>
        );
    }
    return (
        <ul className={styles.grid}>
            {shown.map(group => <GroupCard key={group.id} group={group} />)}
        </ul>
    );
}

type GroupDialog = "members" | "edit" | "delete";

function GroupCard({ group }: { group: StudentGroup }) {
    const { t, plural } = useI18n();
    const [dialog, setDialog] = useState<GroupDialog | null>(null);
    // Закрываем только своё окно: из просмотра переходят в правку, и его закрытие приходит, когда она уже открыта
    const closing = (own: GroupDialog) => () => setDialog(current => current === own ? null : current);
    const { id, name, students } = group;
    const count = plural("students.groups.countPlural", students.length);

    return (
        <li className={styles.card}>
            <Button unstyled className={styles.open} aria-haspopup="dialog" onClick={() => setDialog("members")}>
                <span className={styles.name}>{keepHyphens(name)}</span>
                <span className={styles.count}>{count}</span>
            </Button>
            <ActionMenu
                label={t("students.groups.actions")}
                subject={name}
                items={[
                    { icon: Pencil, label: t("students.groups.edit.title"), onSelect: () => setDialog("edit") },
                    { icon: Trash2, label: t("students.groups.delete"), onSelect: () => setDialog("delete") },
                ]}
            />

            <Dialog wide open={dialog === "members"} onClose={closing("members")} title={name} description={count}>
                {dialog === "members" && (
                    <>
                        <div className={`${styles.preview} ${styles.view}`} tabIndex={0} role="region" aria-label={t("students.groups.members", { name })}>
                            <GroupMembers students={students} />
                        </div>
                        <DialogActions>
                            {/* Нейтральная: красной кнопка станет в окне подтверждения */}
                            <Button variant="tertiary" onClick={() => setDialog("delete")}>
                                <Trash2 size={16} aria-hidden />
                                {t("students.groups.delete")}
                            </Button>
                            <Button variant="primary" onClick={() => setDialog("edit")}>
                                <Pencil size={16} aria-hidden />
                                {t("students.groups.edit.title")}
                            </Button>
                        </DialogActions>
                    </>
                )}
            </Dialog>
            <EditGroup group={group} open={dialog === "edit"} onClose={closing("edit")} />
            <ConfirmDialog
                open={dialog === "delete"}
                onClose={closing("delete")}
                icon={Trash2}
                danger
                label={t("students.groups.delete")}
                title={t("students.groups.deleteTitle", { name })}
                description={t("students.groups.deleteHint")}
                error={t("students.groups.deleteError")}
                action={() => deleteGroup(id)}
            />
        </li>
    );
}
