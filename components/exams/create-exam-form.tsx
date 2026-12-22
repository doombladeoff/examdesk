"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, FileText, Link2, Save, Trash2, Upload, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { createExam, editExam } from "@/app/exam-management-actions";
import { useI18n } from "@/i18n/client";
import { parseAnswerRows } from "@/utils/answers";
import { parseTicketLink } from "@/lib/ticketPreview";
import type { Answer } from "@/types/answer";
import styles from "./exams.module.css";

type InitialExam = { id: string; name: string; ticketUrl: string; students: Answer[]; revision: number };

export function CreateExamForm({ initial }: { initial?: InitialExam }) {
    const { t } = useI18n();
    const router = useRouter();
    const input = useRef<HTMLInputElement>(null);
    const [name, setName] = useState(initial?.name ?? "");
    const [url, setUrl] = useState(initial?.ticketUrl ?? "");
    const [students, setStudents] = useState<Answer[]>(initial?.students ?? []);
    const [studentsChanged, setStudentsChanged] = useState(false);
    const [filename, setFilename] = useState("");
    const [dragging, setDragging] = useState(false);
    const [error, setError] = useState(false);
    const [saveError, setSaveError] = useState(false);
    const [pending, startTransition] = useTransition();
    const readVersion = useRef(0);
    const [reading, setReading] = useState(false);

    async function readFile(file: File) {
        const version = ++readVersion.current;
        setError(false);
        setSaveError(false);
        setReading(true);
        try {
            if (!/\.xlsx?$/i.test(file.name)) throw new Error();
            const [xlsx, buffer] = await Promise.all([import("xlsx"), file.arrayBuffer()]);
            const book = xlsx.read(buffer, { type: "array" });
            const sheet = book.Sheets[book.SheetNames[0]];
            const rows = parseAnswerRows(xlsx.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" }));
            if (!rows.length || rows.length > 5000) throw new Error();
            if (version !== readVersion.current) return;
            setStudents(rows);
            setStudentsChanged(true);
            setFilename(file.name);
        }
        catch {
            if (version === readVersion.current) setError(true);
        }
        finally {
            if (version === readVersion.current) setReading(false);
        }
    }

    function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const emails = students.map(s => s.email.trim().toLowerCase()).filter(Boolean);
        if (!name.trim() || !parseTicketLink(url)
            || new Set(emails).size !== emails.length
            || students.some(s => (s.email.trim() && !/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(s.email.trim()))
                || (s.ticketNumber !== null && (!Number.isSafeInteger(s.ticketNumber) || s.ticketNumber < 1)))) {
            setError(true);
            return;
        }
        setError(false);
        setSaveError(false);
        startTransition(async () => {
            try {
                if (initial) {
                    await editExam(initial.id, initial.revision, name, url, studentsChanged ? students : null);
                }
                else await createExam(name, url, students);
                router.push("/exam");
                router.refresh();
            }
            catch { setSaveError(true); }
        });
    }

    function updateStudent(index: number, patch: Partial<Answer>) {
        setStudents(current => current.map((student, i) => i === index ? { ...student, ...patch } : student));
        setStudentsChanged(true);
    }

    return (
        <form className={styles.form} onSubmit={submit}>
            <section className={styles.formSection}>
                <h2 className={styles.sectionTitle}>
                    <span className={styles.sectionNumber}>1</span>
                    <FileText size={20} aria-hidden />
                    {t("home.examName")}
                </h2>
                <div className={styles.sectionBody}>
                    <input className="input" aria-label={t("home.examName")} placeholder={t("home.examNamePlaceholder")} value={name} maxLength={120} onChange={e => setName(e.target.value)} disabled={pending} />
                </div>
            </section>
            <section className={styles.formSection}>
                <h2 className={styles.sectionTitle}>
                    <span className={styles.sectionNumber}>2</span>
                    <Users size={20} aria-hidden />
                    {t("home.examStudents")}
                </h2>
                <div className={`${styles.sectionBody} ${styles.sectionCard}`}>
                    <button
                        type="button"
                        className={styles.drop}
                        data-dragging={dragging}
                        disabled={pending}
                        onClick={() => input.current?.click()}
                        onDragOver={(e) => {
                            e.preventDefault();
                            setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={(e) => {
                            e.preventDefault();
                            setDragging(false);
                            if (!pending && e.dataTransfer.files[0]) void readFile(e.dataTransfer.files[0]);
                        }}
                    >
                        {filename ? <FileSpreadsheet size={24} /> : <Upload size={24} />}
                        {filename || t("home.examDrop")}
                    </button>
                    <input
                        ref={input}
                        type="file"
                        accept=".xlsx,.xls"
                        hidden
                        onChange={(e) => {
                            if (e.target.files?.[0]) void readFile(e.target.files[0]);
                            e.target.value = "";
                        }}
                    />
                    {students.length > 0 && (
                        <div className="table-wrap">
                            <table className={`table ${styles.studentTable}`}>
                                <thead>
                                    <tr>
                                        <th scope="col">#</th>
                                        <th>{t("assign.answers.colName")}</th>
                                        <th>{t("assign.answers.colEmail")}</th>
                                        <th>{t("assign.answers.colNumber")}</th>
                                        <th scope="col" aria-label={t("common.delete")} />
                                    </tr>
                                </thead>
                                <tbody>
                                    {students.map((s, i) => (
                                        <tr key={i}>
                                            <td className={styles.rowNumber}>{i + 1}</td>
                                            <td>
                                                <input className="input" aria-label={t("assign.answers.colName")} placeholder={t("home.studentNamePlaceholder")} value={s.name} disabled={pending} onChange={e => updateStudent(i, { name: e.target.value })} />
                                            </td>
                                            <td>
                                                <input className="input" type="email" aria-label={t("assign.answers.colEmail")} placeholder="student@example.com" value={s.email} disabled={pending} onChange={e => updateStudent(i, { email: e.target.value })} />
                                            </td>
                                            <td>
                                                <input className="input" type="number" min={1} aria-label={t("assign.answers.colNumber")} placeholder="1" value={s.ticketNumber ?? ""} disabled={pending} onChange={e => updateStudent(i, { ticketNumber: e.target.value ? Number(e.target.value) : null })} />
                                            </td>
                                            <td>
                                                <Button
                                                    variant="danger-soft"
                                                    disabled={pending}
                                                    onClick={() => {
                                                        setStudents(current => current.filter((_, index) => index !== i));
                                                        setStudentsChanged(true);
                                                    }}
                                                >
                                                    <Trash2 size={16} aria-hidden />
                                                    {t("common.delete")}
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <Button
                        variant="secondary"
                        disabled={pending || students.length >= 5000}
                        onClick={() => {
                            setStudents(current => [...current, { name: "", email: "", group: "", choice: "", ticketNumber: null }]);
                            setStudentsChanged(true);
                        }}
                    >
                        <UserPlus size={16} aria-hidden />
                        {t("home.addStudent")}
                    </Button>
                </div>
            </section>
            <section className={styles.formSection}>
                <h2 className={styles.sectionTitle}>
                    <span className={styles.sectionNumber}>3</span>
                    <Link2 size={20} aria-hidden />
                    {t("home.examLink")}
                </h2>
                <div className={styles.sectionBody}>
                    <input className="input" aria-label={t("home.examLink")} type="url" placeholder="https://drive.google.com/file/d/…" value={url} onChange={e => setUrl(e.target.value)} disabled={pending} />
                </div>
            </section>
            {error && <Typography type="body" className="form-error" role="alert">{t("home.examInvalid")}</Typography>}
            {saveError && <Typography type="body" className="form-error" role="alert">{t(initial ? "home.examEditError" : "home.examCreateError")}</Typography>}
            <Button type="submit" variant="primary" disabled={pending || reading} isPending={pending}>
                {!pending && <Save size={16} aria-hidden />}
                {t(initial ? "common.save" : "home.create")}
            </Button>
        </form>
    );
}
