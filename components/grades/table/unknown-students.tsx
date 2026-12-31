import { Select } from "@/components/ui/forms/select";
import { Section } from "@/components/ui/layout/section";
import { useI18n } from "@/i18n/client";
import type { TableRow } from "@/types/grade-table";
import type { TableStudent } from "./import-table";
import styles from "./grade-table.module.css";

type Props = {
    rows: readonly TableRow[];
    students: readonly TableStudent[];
    onLink: (row: number, email: string) => void;
};

/** Строки файла, в которых не узнали студентов проведения: кто это, указывают вручную. */
export function UnknownStudents({ rows, students, onLink }: Props) {
    const { t } = useI18n();
    const linked = new Set(rows.flatMap(row => row.email ?? []));
    const free = students.filter(student => student.email && !linked.has(student.email));
    const unknown = rows.flatMap((row, index) => row.email ? [] : [{ ...row, index }]);
    if (!unknown.length) return null;

    return (
        <Section id="table-unknown" title={t("home.table.unknown", { n: unknown.length })}>
            <div className={styles.panel}>
                <p className={styles.hint}>{t("home.table.unknownText")}</p>
                <div className={styles.unknown}>
                    {unknown.map(({ name, index }) => (
                        <Select
                            key={index}
                            label={name}
                            value=""
                            options={[
                                { value: "", label: t("home.table.choose") },
                                ...free.map(student => ({ value: student.email, label: [student.name || student.email, student.group].filter(Boolean).join(" · ") })),
                            ]}
                            search={{ placeholder: t("home.live.search"), empty: t("home.live.nobody") }}
                            onChange={email => onLink(index, email)}
                        />
                    ))}
                </div>
            </div>
        </Section>
    );
}
