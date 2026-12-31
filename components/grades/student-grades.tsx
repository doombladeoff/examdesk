import { LocalTime } from "@/components/ui/data/local-time";
import { Section } from "@/components/ui/layout/section";
import { getTranslator } from "@/i18n/server";
import type { StudentGrade } from "@/lib/grades/grades";
import styles from "./student-grades.module.css";

/** Оценки в кабинете студента: только те, что показал преподаватель. Экзамен может быть уже в архиве. */
export async function StudentGrades({ grades }: { grades: StudentGrade[] }) {
    const { t } = await getTranslator();

    return (
        <Section id="grades-title" title={t("home.grades.title")}>
            <ul className={styles.list}>
                {grades.map(grade => (
                    <li key={grade.id}>
                        <span className={styles.exam}>
                            <span className={styles.name}>{grade.examName}</span>
                            {grade.heldAt && <span className={styles.date}><LocalTime iso={grade.heldAt} /></span>}
                        </span>
                        <strong className={styles.value}>{grade.value}</strong>
                    </li>
                ))}
            </ul>
        </Section>
    );
}
