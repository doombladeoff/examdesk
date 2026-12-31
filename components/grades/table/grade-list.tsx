import { ChevronDown } from "lucide-react";
import type { Grades } from "@/components/grades/use-grades";
import { Button } from "@/components/ui/actions/button";
import { Section } from "@/components/ui/layout/section";
import { useI18n } from "@/i18n/client";
import type { TableStudent } from "./import-table";
import styles from "./grade-table.module.css";

type Props = {
    students: readonly TableStudent[];
    grades: Grades;
    fromFile: ReadonlyMap<string, string>;
    open: boolean;
    onToggle: () => void;
};

/** Все студенты проведения с оценкой за экзамен, даже если в загруженном файле кого-то нет. Свёрнутый список показывает только, сколько оценено. */
export function GradeList({ students, grades, fromFile, open, onToggle }: Props) {
    const { t } = useI18n();
    const list = students.map(({ name, email }) => ({ name: name || email, value: grades.get(email)?.value ?? fromFile.get(email) ?? null }));
    const graded = list.filter(({ value }) => value !== null).length;
    return (
        <Section
            id="table-grades"
            title={t("home.table.grades")}
            action={(
                <div className={styles.listTools}>
                    <span className={styles.muted}>{t("home.grades.graded", { n: graded, total: list.length })}</span>
                    <Button variant="secondary" size="sm" className={styles.toggle} aria-expanded={open} aria-controls="table-grades-list" onClick={onToggle}>
                        {t(open ? "shell.alerts.collapse" : "shell.alerts.expand")}
                        <ChevronDown size={16} aria-hidden />
                    </Button>
                </div>
            )}
        >
            <ol id="table-grades-list" className={styles.students} hidden={!open}>
                {list.map(({ name, value }, index) => (
                    <li key={index}>
                        <span className={styles.number} aria-hidden>{index + 1}</span>
                        <span className={styles.studentName}>{name}</span>
                        {value === null ? <span className={styles.muted}>{t("home.grades.ungraded")}</span> : <span className={styles.grade}>{value}</span>}
                    </li>
                ))}
            </ol>
        </Section>
    );
}
