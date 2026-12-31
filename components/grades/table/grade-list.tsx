import type { useGrades } from "@/components/grades/use-grades";
import { Section } from "@/components/ui/layout/section";
import { useI18n } from "@/i18n/client";
import type { TableStudent } from "./import-table";
import styles from "./grade-table.module.css";

type Props = { students: readonly TableStudent[]; grades: ReturnType<typeof useGrades>; fromFile: ReadonlyMap<string, string> };

/** Все студенты проведения с оценкой за экзамен, даже если в загруженном файле кого-то нет. */
export function GradeList({ students, grades, fromFile }: Props) {
    const { t } = useI18n();
    const list = students.map(({ name, email }) => ({ name: name || email, value: grades.get(email)?.value ?? fromFile.get(email) ?? null }));
    const graded = list.filter(({ value }) => value !== null).length;
    return (
        <Section
            id="table-grades"
            title={t("home.table.grades")}
            action={<span className={styles.muted}>{t("home.grades.graded", { n: graded, total: list.length })}</span>}
        >
            <ol className={styles.students}>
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
