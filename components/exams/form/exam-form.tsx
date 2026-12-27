"use client";

import { useCallback, useId, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleAlert, FileSpreadsheet, Pencil, Save, Upload, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { DatePicker } from "@/components/ui/forms/date-picker";
import { FileDrop } from "@/components/ui/forms/file-drop";
import { FormError } from "@/components/ui/forms/form-error";
import { Select } from "@/components/ui/forms/select";
import { TimeInput } from "@/components/ui/forms/time-input";
import { Section } from "@/components/ui/layout/section";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";
import { createExam, editExam } from "@/lib/actions/exams";
import { parseTicketLink } from "@/lib/tickets/ticket-link";
import type { TicketSet } from "@/lib/tickets/ticket-sets";
import type { Answer } from "@/types/answer";
import type { ExamSchedule } from "@/types/exam-schedule";
import type { StudentGroup } from "@/types/group";
import { completeTime } from "@/utils/date/time-input";
import { EMPTY_SCHEDULE, findScheduleError, type ScheduleError } from "@/utils/exams/schedule";
import { groupToAnswers } from "@/utils/groups/groups";
import { MAX_EXAM_NAME, MAX_EXAM_STUDENTS, findStudentRowError, type StudentRowError } from "@/utils/validation/exam-validation";
import { findRepeatedTicket, findRepeats } from "@/utils/tickets/distribute-tickets";
import { cn } from "@/utils/styles/cn";
import { readAnswersFile } from "@/utils/answers/read-answers-file";
import { RandomTickets } from "./random-tickets";
import { StudentFields } from "./student-fields";
import styles from "./exam-form.module.css";

type InitialExam = { id: string; name: string; ticketUrl: string; students: Answer[]; revision: number; schedule: ExamSchedule; uniqueTickets: boolean | null };
type Errors = { name?: boolean; link?: boolean; schedule?: ScheduleError; row?: StudentRowError; file?: boolean; save?: boolean };

const ROW_ERRORS: Record<StudentRowError["reason"], MessageKey> = {
    email: "home.errorEmail",
    duplicate: "home.errorDuplicate",
    ticket: "home.errorTicket",
    name: "home.errorStudentName",
};

const SCHEDULE_ERRORS: Record<ScheduleError, MessageKey> = {
    date: "home.schedule.errorTime",
    time: "home.schedule.errorTime",
    incomplete: "home.schedule.errorIncomplete",
    order: "home.schedule.errorOrder",
};

/** Билеты уже розданы без единого повтора: значит, так и задумано. */
const looksUnique = (students: Answer[]) =>
    students.filter(student => student.ticketNumber !== null).length > 1 && !findRepeatedTicket(students, true);

/** Создание и изменение экзамена: название, ссылка на билеты и список студентов. */
export function ExamForm({ initial, ticketSets, groups }: {
    initial?: InitialExam;
    ticketSets: Pick<TicketSet, "id" | "name" | "url">[];
    groups: StudentGroup[];
}) {
    const { t, plural } = useI18n();
    const router = useRouter();
    const id = useId();
    const form = useRef<HTMLFormElement>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const [name, setName] = useState(initial?.name ?? "");
    const [url, setUrl] = useState(initial?.ticketUrl ?? "");
    const [students, setStudents] = useState<Answer[]>(initial?.students ?? []);
    const [schedule, setSchedule] = useState(initial?.schedule ?? EMPTY_SCHEDULE);
    /** Билеты не повторяются ни у кого, а не только внутри группы. */
    const [unique, setUnique] = useState(() => initial ? initial.uniqueTickets ?? looksUnique(initial.students) : false);
    const [studentsChanged, setStudentsChanged] = useState(false);
    const [filename, setFilename] = useState("");
    /** Загруженная группа, из которой взят список. */
    const [groupId, setGroupId] = useState("");
    /** Сколько первых строк пришло из группы. Они закрыты от правок, новые всегда добавляются после них. */
    const [groupRows, setGroupRows] = useState(0);
    const [editingGroup, setEditingGroup] = useState(false);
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
            setUnique(looksUnique(rows));
            setStudentsChanged(true);
            setFilename(file.name);
            setGroupId("");
            setGroupRows(0);
            setDistributed(0);
        }
        catch {
            if (version === readVersion.current) setErrors(prev => ({ ...prev, file: true }));
        }
        finally {
            if (version === readVersion.current) setReading(false);
        }
    }

    /** Список группы заменяет текущий, как и новый файл. Без группы форма снова ждёт файл. */
    function pickGroup(value: string) {
        const group = groups.find(item => item.id === value);
        readVersion.current++; // файл, который ещё читается, не должен заменить выбор
        setReading(false);
        setGroupId(value);
        setStudents(group ? groupToAnswers(group) : []);
        setUnique(group?.students.some(student => student.group) ?? false);
        setGroupRows(group?.students.length ?? 0);
        setEditingGroup(false);
        setStudentsChanged(true);
        setFilename("");
        setDistributed(0);
        setErrors(prev => ({ ...prev, file: false, row: undefined }));
    }

    function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const row = findStudentRowError(students) ?? undefined;
        // Enter отправляет форму, не дожидаясь, пока поле времени допишет нули
        const when = { ...schedule, start: completeTime(schedule.start ?? "") || null, end: completeTime(schedule.end ?? "") || null };
        setSchedule(when);
        const next: Errors = { name: !name.trim(), link: !parseTicketLink(url), schedule: findScheduleError(when) ?? undefined, row };
        setErrors(next);
        if (next.name || next.link || next.schedule || row) {
            // Фокус на первое поле с ошибкой, после того как оно помечено
            requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
            return;
        }
        startTransition(async () => {
            const options = { schedule: when, uniqueTickets: unique };
            try {
                if (initial) await editExam(initial.id, initial.revision, name, url, studentsChanged ? students : null, options);
                else await createExam(name, url, students, options);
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
        setGroupRows(current => index < current ? current - 1 : current);
        setStudentsChanged(true);
        setErrors(prev => prev.row ? { ...prev, row: undefined } : prev);
    }, []);

    const pickFile = () => fileInput.current?.click();
    const repeats = useMemo(() => findRepeats(students, unique), [students, unique]);
    const changeTime = (patch: Partial<ExamSchedule>) => {
        setSchedule(current => ({ ...current, ...patch }));
        setErrors(prev => prev.schedule ? { ...prev, schedule: undefined } : prev);
    };
    const ticketSet = ticketSets.find(set => set.url === url.trim());
    const rowError = errors.row && t(ROW_ERRORS[errors.row.reason], { n: errors.row.index + 1 });

    return (
        <form
            ref={form}
            className={styles.form}
            onSubmit={submit}
            noValidate
            // Файл можно бросить в любое место формы, перетаскивание текста между полями не трогаем
            onDragOver={(e) => {
                if (!e.dataTransfer.types.includes("Files")) return;
                e.preventDefault();
                setDragging(!pending);
            }}
            onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
            }}
            onDrop={(e) => {
                if (!e.dataTransfer.types.includes("Files")) return;
                e.preventDefault();
                setDragging(false);
                if (!pending && e.dataTransfer.files[0]) void readFile(e.dataTransfer.files[0]);
            }}
        >
            <Section id={`${id}-info`} title={t("home.examInfo")}>
                <div className={cn("card", styles.info)}>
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
                        <Select
                            label={t("home.ticketSet")}
                            value={ticketSet?.id ?? ""}
                            options={[
                                { value: "", label: t("home.ticketSetOwn") },
                                ...ticketSets.map(set => ({ value: set.id, label: set.name })),
                            ]}
                            disabled={pending}
                            onChange={(value) => {
                                setUrl(ticketSets.find(set => set.id === value)?.url ?? "");
                                setErrors(prev => prev.link ? { ...prev, link: false } : prev);
                            }}
                        />
                    )}
                    {/* У готового набора ссылка уже есть */}
                    {(!ticketSet || errors.link) && (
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
                    )}
                    <DatePicker
                        label={t("home.schedule.date")}
                        placeholder={t("home.schedule.none")}
                        value={schedule.date ?? ""}
                        disabled={pending}
                        onChange={date => changeTime({ date: date || null })}
                    />
                    <div className={styles.fieldGroup} role="group" aria-labelledby={`${id}-time`}>
                        <span className="field" id={`${id}-time`}>{t("home.schedule.time")}</span>
                        <div className={styles.times}>
                            <TimeInput
                                label={t("home.schedule.start")}
                                placeholder="10:00"
                                value={schedule.start ?? ""}
                                disabled={pending}
                                invalid={!!errors.schedule}
                                describedBy={`${id}-time-error`}
                                onChange={start => changeTime({ start: start || null })}
                            />
                            <span aria-hidden>–</span>
                            <TimeInput
                                label={t("home.schedule.end")}
                                placeholder="12:00"
                                value={schedule.end ?? ""}
                                disabled={pending}
                                invalid={!!errors.schedule}
                                describedBy={`${id}-time-error`}
                                onChange={end => changeTime({ end: end || null })}
                            />
                        </div>
                        <div id={`${id}-time-error`}><FormError>{errors.schedule && t(SCHEDULE_ERRORS[errors.schedule])}</FormError></div>
                    </div>
                </div>
            </Section>

            <Section
                id={`${id}-students`}
                title={t("home.examStudents")}
                action={students.length > 0 && <span className="badge">{t("home.studentsCount", { n: students.length })}</span>}
            >
                <input
                    ref={fileInput}
                    type="file"
                    accept=".xlsx,.xls,.html,.htm"
                    hidden
                    onChange={(e) => {
                        if (e.target.files?.[0]) void readFile(e.target.files[0]);
                        e.target.value = "";
                    }}
                />
                {groups.length > 0 && (
                    <div className="card">
                        <Select
                            label={t("home.examGroup")}
                            search={{ placeholder: t("home.examGroupSearch"), empty: t("home.examGroupEmpty") }}
                            value={groupId}
                            options={[
                                { value: "", label: t("home.examGroupNone") },
                                ...groups.map(group => ({ value: group.id, label: `${group.name} · ${plural("home.studentsPlural", group.students.length)}` })),
                            ]}
                            disabled={pending}
                            onChange={pickGroup}
                        />
                    </div>
                )}
                {students.length === 0 && (
                    <FileDrop
                        title={t(reading ? "home.examReading" : dragging ? "home.examDropRelease" : "home.examDrop")}
                        hint={t("home.examDropHint")}
                        note={t("home.examStudentsHint")}
                        dragging={dragging}
                        reading={reading}
                        disabled={pending}
                        onPick={pickFile}
                    />
                )}
                {students.length > 0 && (
                    <div className={cn("card", styles.list)} data-dragging={dragging || undefined}>
                        <div className={styles.tools}>
                            <Button variant="secondary" disabled={pending || reading} onClick={pickFile}>
                                {filename ? <FileSpreadsheet size={16} aria-hidden /> : <Upload size={16} aria-hidden />}
                                {t(reading ? "home.examReading" : dragging ? "home.examDropRelease" : filename ? "home.examFileReplace" : "home.examFileUpload")}
                            </Button>
                            <RandomTickets
                                students={students}
                                ticketUrl={url}
                                unique={unique}
                                disabled={pending || reading}
                                onDistribute={(rows, assigned, together) => {
                                    setStudents(rows);
                                    setUnique(together);
                                    setStudentsChanged(true);
                                    setDistributed(assigned);
                                    setErrors(prev => ({ ...prev, row: undefined }));
                                }}
                            />
                            {groupRows > 0 && (
                                <Button variant="secondary" disabled={pending} onClick={() => setEditingGroup(!editingGroup)}>
                                    {editingGroup ? <Check size={16} aria-hidden /> : <Pencil size={16} aria-hidden />}
                                    {t(editingGroup ? "home.groupEditDone" : "home.groupEdit")}
                                </Button>
                            )}
                            {filename && <Typography type="body-sm" color="muted" className={styles.filename}>{filename}</Typography>}
                        </div>
                        <Typography type="body-sm" color="muted" role="status" className={styles.status}>
                            {distributed > 0 && t("home.randomDone", { n: distributed })}
                        </Typography>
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
                                        locked={!editingGroup && i < groupRows}
                                        repeated={repeats.rows.has(i)}
                                        invalid={errors.row?.index === i ? errors.row.reason : undefined}
                                        onChange={updateStudent}
                                        onRemove={removeStudent}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <div className={styles.after}>
                    <Typography type="body-sm" color="muted" role="status" className={styles.repeats}>
                        {repeats.tickets.length > 0 && (
                            <>
                                <CircleAlert size={16} aria-hidden />
                                <span>{t(unique ? "home.ticketsRepeatedAll" : "home.ticketsRepeated", { tickets: repeats.tickets.join(", ") })}</span>
                            </>
                        )}
                    </Typography>
                    <FormError>{errors.file ? t("home.errorFile") : rowError}</FormError>
                    <Button
                        variant="secondary"
                        disabled={pending || reading || students.length >= MAX_EXAM_STUDENTS}
                        onClick={() => {
                            setStudents(current => [...current, { name: "", email: "", group: "", choice: "", ticketNumber: null }]);
                            setStudentsChanged(true);
                        }}
                    >
                        <UserPlus size={16} aria-hidden />
                        {t(students.length ? "home.addStudent" : "home.addStudentManually")}
                    </Button>
                </div>
            </Section>

            <div className={styles.footer}>
                <FormError>{errors.save && t(initial ? "home.examEditError" : "home.examCreateError")}</FormError>
                <Button type="submit" variant="primary" size="lg" disabled={reading} isPending={pending}>
                    {!pending && <Save size={18} aria-hidden />}
                    {t(initial ? "common.save" : "home.createExam")}
                </Button>
            </div>
        </form>
    );
}
