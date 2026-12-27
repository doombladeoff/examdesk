"use client";

import { ChevronRight, Trash2 } from "lucide-react";
import { Section } from "@/components/ui/layout/section";
import { ConfirmAction } from "@/components/ui/overlay/confirm-action";
import { useI18n } from "@/i18n/client";
import { deleteGroup } from "@/lib/actions/groups";
import type { StudentGroup } from "@/types/group";
import { EditGroup } from "./edit-group";
import { GroupMembers } from "./group-members";
import styles from "./groups.module.css";

/** Загруженные группы. Строка раскрывает список участников. */
export function GroupsList({ groups }: { groups: StudentGroup[] }) {
    const { t, plural } = useI18n();
    if (!groups.length) return null;

    return (
        <Section id="student-groups" title={t("students.groups.title")}>
            <ul className={styles.list}>
                {groups.map((group) => {
                    const { id, name, students } = group;
                    return (
                        <li key={id} className={styles.group}>
                            <details>
                                <summary className={styles.summary}>
                                    <ChevronRight className={styles.chevron} size={18} aria-hidden />
                                    <span className={styles.name}>{name}</span>
                                    <span className={styles.count}>{plural("students.groups.countPlural", students.length)}</span>
                                </summary>
                                <GroupMembers students={students} />
                            </details>
                            <div className={styles.actions}>
                                <EditGroup group={group} />
                                <ConfirmAction
                                    icon={Trash2}
                                    danger
                                    label={t("students.groups.delete")}
                                    subject={name}
                                    title={t("students.groups.deleteTitle", { name })}
                                    description={t("students.groups.deleteHint")}
                                    error={t("students.groups.deleteError")}
                                    action={() => deleteGroup(id)}
                                />
                            </div>
                        </li>
                    );
                })}
            </ul>
        </Section>
    );
}
