"use client";

import { useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import { GroupsGrid } from "@/components/students/groups/groups-grid";
import { StudentsList } from "@/components/students/list/students-list";
import { SearchInput } from "@/components/ui/forms/search-input";
import { Tabs } from "@/components/ui/navigation/tabs";
import { useI18n } from "@/i18n/client";
import type { StudentGroup } from "@/types/group";
import type { StudentListItem } from "@/types/student";
import { replaceParam } from "@/utils/url/replace-param";
import styles from "./students-tabs.module.css";

/** Студенты и группы на отдельных вкладках. Открытая вкладка хранится в адресе: ?tab=groups. */
export function StudentsTabs({ students, groups }: { students: StudentListItem[]; groups: StudentGroup[] }) {
    const { t } = useI18n();
    const id = useId();
    const [query, setQuery] = useState("");
    const tab = useSearchParams().get("tab") === "groups" ? "groups" : "students";

    return (
        <>
            <div className={styles.bar}>
                <Tabs
                    id={id}
                    label={t("students.tabs")}
                    value={tab}
                    onChange={next => replaceParam("tab", next === "groups" ? next : null)}
                    items={[
                        { value: "students", label: t("shell.nav.students"), count: students.length },
                        { value: "groups", label: t("students.groups.title"), count: groups.length },
                    ]}
                />
                {tab === "groups" && groups.length > 0 && (
                    <SearchInput
                        className={styles.search}
                        placeholder={t("students.groups.search")}
                        label={t("students.groups.search")}
                        value={query}
                        onChange={setQuery}
                    />
                )}
            </div>
            {/* Обе вкладки остаются на странице: поиск и выбор студентов не сбрасываются */}
            <div role="tabpanel" id={`${id}-panel-students`} aria-labelledby={`${id}-tab-students`} hidden={tab !== "students"}>
                <StudentsList students={students} />
            </div>
            <div role="tabpanel" id={`${id}-panel-groups`} aria-labelledby={`${id}-tab-groups`} hidden={tab !== "groups"}>
                <GroupsGrid groups={groups} query={query} />
            </div>
        </>
    );
}
