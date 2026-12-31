"use client";

import { useId, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { StudentProgress } from "@/components/exams/progress/student-progress";
import { useGrades, type RunGrades } from "@/components/grades/use-grades";
import profile from "@/components/profile/profile.module.css";
import { Section } from "@/components/ui/layout/section";
import { Tabs } from "@/components/ui/navigation/tabs";
import { useI18n } from "@/i18n/client";
import type { RunStudent } from "@/types/exam-run";
import type { GradeTable as Table } from "@/types/grade-table";
import { replaceParam } from "@/utils/url/replace-param";

/** Код таблицы большой, а нужен только тому, кто её открыл. */
const GradeTable = dynamic(() => import("@/components/grades/table/grade-table").then(module => module.GradeTable));

type Props = {
    /** Название экзамена. */
    name: string;
    students: RunStudent[];
    grades: RunGrades;
    /** Сохранённая таблица оценок. null: её ещё не меняли. */
    table: Table | null;
    /** Таблица из одних студентов. */
    roster: Table;
    /** Сведения и ход экзамена: стоят рядом со студентами. */
    aside: ReactNode;
};

/** Студенты и таблица оценок одного проведения. Открытая вкладка хранится в адресе: ?tab=table. */
export function ReportTabs({ name, students, grades: loaded, table, roster, aside }: Props) {
    const { t } = useI18n();
    const id = useId();
    // Общие для обеих вкладок: оценка из списка сразу видна в таблице и наоборот
    const grades = useGrades(loaded);
    const tab = useSearchParams().get("tab") === "table" ? "table" : "students";
    const [opened, setOpened] = useState(tab === "table");
    if (tab === "table" && !opened) setOpened(true);

    return (
        <div>
            <Tabs
                id={id}
                label={t("home.report.tabs")}
                value={tab}
                onChange={next => replaceParam("tab", next === "table" ? next : null)}
                items={[
                    { value: "students", label: t("home.report.students"), count: students.length },
                    { value: "table", label: t("home.table.title") },
                ]}
            />
            {/* Обе вкладки остаются на странице: поиск и введённое не сбрасываются */}
            <div role="tabpanel" id={`${id}-panel-students`} aria-labelledby={`${id}-tab-students`} hidden={tab !== "students"}>
                <div className={profile.layout}>
                    <div className={profile.column}>
                        <Section id="report-students" title={t("home.report.students")}>
                            <StudentProgress students={students} byEmail={new Map(students.map(student => [student.email, student]))} finished grades={grades} />
                        </Section>
                    </div>
                    <div className={profile.column}>{aside}</div>
                </div>
            </div>
            <div role="tabpanel" id={`${id}-panel-table`} aria-labelledby={`${id}-tab-table`} hidden={tab !== "table"}>
                {opened && (
                    <GradeTable
                        table={table}
                        name={name}
                        roster={roster}
                        students={students.map(({ name, email, group }) => ({ name, email, group }))}
                        run={loaded.run}
                        grades={grades}
                    />
                )}
            </div>
        </div>
    );
}
