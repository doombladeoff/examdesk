"use client";

import { useCallback, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, Save, Upload, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { FormError } from "@/components/ui/forms/form-error";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";
import { createExam, editExam } from "@/lib/actions/exams";
import { parseTicketLink } from "@/lib/tickets/ticket-link";
import type { TicketSet } from "@/lib/tickets/ticket-sets";
import type { Answer } from "@/types/answer";
import { MAX_EXAM_NAME, MAX_EXAM_STUDENTS, findStudentRowError, type StudentRowError } from "@/utils/validation/exam-validation";
import { readAnswersFile } from "@/utils/answers/read-answers-file";
import { RandomTickets } from "./random-tickets";
import { StudentFields } from "./student-fields";
import styles from "./exam-form.module.css";

type InitialExam = { id: string; name: string; ticketUrl: string; students: Answer[]; revision: number };
type Errors = { name?: boolean; link?: boolean; row?: StudentRowError; file?: boolean; save?: boolean };

const ROW_ERRORS: Record<StudentRowError["reason"], MessageKey> = {
    email: "home.errorEmail",
    duplicate: "home.errorDuplicate",
    ticket: "home.errorTicket",
    name: "home.errorStudentName",
};

/** Создание и изменение экзамена: название, ссылка на билеты и список студентов. */
export function ExamForm({ initial, ticketSets }: { initial?: InitialExam; ticketSets: Pick<TicketSet, "id" | "name" | "url">[] }) {
    const { t } = useI18n();
    const router = useRouter();
    const id = useId();
    const form = useRef<HTMLFormElement>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const [name, setName] = useState(initial?.name ?? "");
    const [url, setUrl] = useState(initial?.ticketUrl ?? "");
    const [students, setStudents] = useState<Answer[]>(initial?.students ?? []);
    const [studentsChanged, setStudentsChanged] = useState(false);
    const [filename, setFilename] = useState("");
    /** Скольким студентам только что розданы билеты. */
    const [distributed, setDistributed] = useState(0);
    const [dragging, setDragging] = useState(false);
    const [errors, setErrors] = useState<Errors>({});
    const [pending, startTransition] = useTransition();
    const [reading, setReading] = useState(false);
    const readVersion = useRef(0);

    async function readFile(file: File) {
        const version = ++readVersion.current;
        setErrors(prev => ({ ...prev, file: false, row: undefined }));
        setReading(true);
        try {
            const rows = await readAnswersFile(file);
            if (version !== readVersion.current) return;
            setStudents(rows);
            setStudentsChanged(true);
            setFilename(file.name);
            setDistributed(0);
        }
        catch {
            if (version === readVersion.current) setErrors(prev => ({ ...prev, file: true }));
        }
        finally {
            if (version === readVersion.current) setReading(false);
        }
    }

    function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const row = findStudentRowError(students) ?? undefined;
        const next: Errors = { name: !name.trim(), link: !parseTicketLink(url), row };
        setErrors(next);
        if (next.name || next.link || row) {
            // Фокус на первое поле с ошибкой, после того как оно помечено
            requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
            return;
        }
        startTransition(async () => {
            try {
                if (initial) await editExam(initial.id, initial.revision, name, url, studentsChanged ? students : null);
                else await createExam(name, url, students);
                router.push("/exam");
                router.refresh();
            }
            catch { setErrors({ save: true }); }
        });
    }

    const updateStudent = useCallback((index: number, patch: Partial<Answer>) => {
        setStudents(current => current.map((student, i) => i === index ? { ...student, ...patch } : student));
        setStudentsChanged(true);
        setErrors(prev => prev.row?.index === index ? { ...prev, row: undefined } : prev);
    }, []);

    const removeStudent = useCallback((index: number) => {
        setStudents(current => current.filter((_, i) => i !== index));
        setStudentsChanged(true);
        setErrors(prev => prev.row ? { ...prev, row: undefined } : prev);
    }, []);

    const rowError = errors.row && t(ROW_ERRORS[errors.row.reason], { n: errors.row.index + 1 });

    return (
        <form ref={form} className={styles.form} onSubmit={submit} noValidate>
            <section className={styles.section}>
                <div className={styles.fieldGroup}>
                    <label className="field" htmlFor={`${id}-name`}>{t("home.examName")}</label>
                    <input
                        id={`${id}-name`}
                        className="input"
                        placeholder={t("home.examNamePlaceholder")}
                        value={name}
                        maxLength={MAX_EXAM_NAME}
                        disabled={pending}
                        aria-invalid={errors.name || undefined}
                        aria-describedby={`${id}-name-error`}
                        onChange={(e) => {
                            setName(e.target.value);
                            setErrors(prev => prev.name ? { ...prev, name: false } : prev);
                        }}
                    />
                    <div id={`${id}-name-error`}><FormError>{errors.name && t("home.errorName")}</FormError></div>
                </div>
                {ticketSets.length > 0 && (
                    <div className={styles.fieldGroup}>
                        <label className="field" htmlFor={`${id}-set`}>{t("home.ticketSet")}</label>
                        <select
                            id={`${id}-set`}
                            className="input"
                            value={ticketSets.find(set => set.url === url.trim())?.id ?? ""}
                            disabled={pending}
                            onChange={(e) => {
                                setUrl(ticketSets.find(set => set.id === e.target.value)?.url ?? "");
                                setErrors(prev => prev.link ? { ...prev, link: false } : prev);
                            }}
                        >
                            <option value="">{t("home.ticketSetOwn")}</option>
                            {ticketSets.map(set => <option key={set.id} value={set.id}>{set.name}</option>)}
                        </select>
                    </div>
                )}
                <div className={styles.fieldGroup}>
                    <label className="field" htmlFor={`${id}-link`}>{t("home.examLink")}</label>
                    <input
                        id={`${id}-link`}
                        className="input"
                        type="url"
                        inputMode="url"
                        placeholder="https://drive.google.com/file/d/…"
                        value={url}
                        disabled={pending}
                        aria-invalid={errors.link || undefined}
                        aria-describedby={`${id}-link-hint ${id}-link-error`}
                        onChange={(e) => {
                            setUrl(e.target.value);
                            setErrors(prev => prev.link ? { ...prev, link: false } : prev);
                        }}
                    />
                    <Typography type="body-sm" color="muted" id={`${id}-link-hint`}>{t("home.examLinkHint")}</Typography>
                    <div id={`${id}-link-error`}><FormError>{errors.link && t("home.errorLink")}</FormError></div>
                </div>
            </section>

            <section className={styles.section} aria-labelledby={`${id}-students`}>
                <div className={styles.sectionHead}>
                    <Typography type="h4" as="h2" id={`${id}-students`}>{t("home.examStudents")}</Typography>
                    {students.length > 0 && <span className="badge">{t("home.studentsCount", { n: students.length })}</span>}
                </div>
                <button
                    type="button"
                    className={styles.drop}
                    data-dragging={dragging}
                    disabled={pending}
                    aria-describedby={`${id}-file-hint`}
                    onClick={() => fileInput.current?.click()}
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
                    {filename ? <FileSpreadsheet size={22} aria-hidden /> : <Upload size={22} aria-hidden />}
                    <span>{filename || t("home.examDrop")}</span>
                </button>
                <input
                    ref={fileInput}
                    type="file"
                    accept=".xlsx,.xls"
                    hidden
                    onChange={(e) => {
                        if (e.target.files?.[0]) void readFile(e.target.files[0]);
                        e.target.value = "";
                    }}
                />
                <Typography type="body-sm" color="muted" id={`${id}-file-hint`}>{t("home.examStudentsHint")}</Typography>
                <FormError>{errors.file && t("home.errorFile")}</FormError>

                {students.length > 0 && (
                    <table className={styles.students}>
                        <thead>
                            <tr>
                                <th scope="col">#</th>
                                <th scope="col">{t("home.studentName")}</th>
                                <th scope="col">{t("home.studentEmail")}</th>
                                <th scope="col">{t("home.studentGroup")}</th>
                                <th scope="col">{t("home.studentTicket")}</th>
                                <th scope="col"><span className="sr-only">{t("common.delete")}</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((student, i) => (
                                <StudentFields
                                    key={i}
                                    index={i}
                                    student={student}
                                    disabled={pending}
                                    invalid={errors.row?.index === i ? errors.row.reason : undefined}
                                    onChange={updateStudent}
                                    onRemove={removeStudent}
                                />
                            ))}
                        </tbody>
                    </table>
                )}
                <FormError>{rowError}</FormError>
                <div className={styles.tools}>
                    <Button
                        variant="secondary"
                        disabled={pending || students.length >= MAX_EXAM_STUDENTS}
                        onClick={() => {
                            setStudents(current => [...current, { name: "", email: "", group: "", choice: "", ticketNumber: null }]);
                            setStudentsChanged(true);
                        }}
                    >
                        <UserPlus size={16} aria-hidden />
                        {t("home.addStudent")}
                    </Button>
                    <RandomTickets
                        students={students}
                        ticketUrl={url}
                        disabled={pending || reading}
                        onDistribute={(rows, assigned) => {
                            setStudents(rows);
                            setStudentsChanged(true);
                            setDistributed(assigned);
                            setErrors(prev => ({ ...prev, row: undefined }));
                        }}
                    />
                </div>
                <Typography type="body-sm" color="muted" role="status" className={styles.status}>
                    {distributed > 0 && t("home.randomDone", { n: distributed })}
                </Typography>
            </section>

            <div className={styles.footer}>
                <FormError>{errors.save && t(initial ? "home.examEditError" : "home.examCreateError")}</FormError>
                <Button type="submit" variant="primary" size="lg" disabled={reading} isPending={pending}>
                    {!pending && <Save size={18} aria-hidden />}
                    {t(initial ? "common.save" : "home.create")}
                </Button>
            </div>
        </form>
    );
}
