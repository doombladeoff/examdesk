"use client";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { useCallback, useMemo, useRef, useState } from "react";
import * as m from "motion/react-m";
import {
    CircleCheck,
    Database,
    Download,
    FileSpreadsheet,
    FileText,
    TriangleAlert,
    Upload,
    UserX,
} from "lucide-react";
import { writeAnswersChunk } from "@/app/(pages)/admin/assign-tickets/actions";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { FormError } from "@/components/ui/form-error";
import { Progress } from "@/components/ui/progress";
import { SearchInput } from "@/components/ui/search-input";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";
import type { Answer, Status } from "@/types/answer";
import { cn } from "@/utils/cn";
import { parseAnswerRows } from "@/utils/answers";
import { stagger } from "@/utils/css";
import { downloadJson } from "@/utils/download";
import { fadeIn, spring } from "@/utils/motion";
import { matchesTokens, tokenize } from "@/utils/search";
import { AnswersTable } from "./answers-table";
import styles from "./answers-upload.module.css";

const CHUNK_SIZE = 50;

export function AnswersUpload() {
    const { t } = useI18n();
    const [answers, setAnswers] = useState<Answer[]>([]);
    const [fileName, setFileName] = useState("");
    // Ключ, а не текст: сообщение переводится при показе и следует за сменой языка
    const [error, setError] = useState<MessageKey | "">("");
    const [dragging, setDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const [search, setSearch] = useState("");
    const [statuses, setStatuses] = useState<Record<number, Status>>({});
    const [running, setRunning] = useState(false);
    const [progress, setProgress] = useState({ done: 0, total: 0 });
    const [denied, setDenied] = useState(false);

    const handleFile = useCallback(
        async (file: File) => {
            if (running) return;
            setError("");
            if (!/\.xlsx?$/i.test(file.name)) {
                setError("assign.answers.errXlsx");
                return;
            }
            try {
                // xlsx тяжёлый: грузим его только когда выбран файл, а не вместе со страницей
                const [XLSX, buffer] = await Promise.all([
                    import("xlsx"),
                    file.arrayBuffer(),
                ]);
                const wb = XLSX.read(buffer, { type: "array" });
                const sheet = wb.Sheets[wb.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
                    defval: "",
                });
                const result = parseAnswerRows(rows);
                if (!result.length) {
                    setError("assign.answers.errNoRows");
                    return;
                }
                setFileName(file.name);
                setAnswers(result);
                setStatuses({});
                setDenied(false);
                setSearch("");
            }
            catch {
                setError("assign.answers.errRead");
            }
        },
        [running],
    );

    const onDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFile(file);
    };

    const handleDownload = () =>
        downloadJson(
            answers,
            (fileName.replace(/\.xlsx?$/i, "") || "answers") + ".json",
        );

    const writeToDb = async () => {
        if (running || !answers.length) return;
        const total = answers.length;
        setRunning(true);
        setDenied(false);
        setStatuses({});
        setProgress({ done: 0, total });

        let done = 0;

        for (let start = 0; start < total; start += CHUNK_SIZE) {
            const chunk = answers.slice(start, start + CHUNK_SIZE);
            let res;
            try {
                res = await writeAnswersChunk(chunk);
            }
            catch {
                const failed: Record<number, Status> = {};
                chunk.forEach((_, k) => {
                    failed[start + k] = { state: "error", msg: "network" };
                });
                setStatuses(s => ({ ...s, ...failed }));
                done += chunk.length;
                setProgress({ done, total });
                continue;
            }

            if (!res.ok) {
                if (res.reason === "unauthorized") setDenied(true);
                else setError("home.examNameRequired");
                break;
            }

            const patch: Record<number, Status> = {};
            res.statuses.forEach((st, k) => {
                patch[start + k] = st;
            });
            setStatuses(s => ({ ...s, ...patch }));
            done += chunk.length;
            setProgress({ done, total });
        }

        setRunning(false);
    };
    const stats = useMemo(() => {
        const v = Object.values(statuses);
        return {
            ok: v.filter(s => s.state === "ok").length,
            missing: v.filter(s => s.state === "missing").length,
            error: v.filter(s => s.state === "error").length,
        };
    }, [statuses]);

    const rows = useMemo(() => {
        const tokens = tokenize(search);
        return answers
            .map((a, i) => ({ a, i }))
            .filter(({ a }) => matchesTokens(a.email, tokens));
    }, [answers, search]);

    const statItems = [
        {
            label: t("assign.answers.statRecords"),
            value: answers.length,
            tone: "",
            icon: FileText,
        },
        {
            label: t("assign.answers.statUpdated"),
            value: stats.ok,
            tone: styles.ok,
            icon: CircleCheck,
        },
        {
            label: t("assign.answers.statMissing"),
            value: stats.missing,
            tone: styles.warn,
            icon: UserX,
        },
        {
            label: t("assign.answers.statErrors"),
            value: stats.error,
            tone: styles.err,
            icon: TriangleAlert,
        },
    ];

    return (
        <div className={styles.root}>
            <div className={styles.stats}>
                {statItems.map(({ label, value, tone, icon: Icon }, index) => (
                    <div
                        key={label}
                        className={cn("card fade-in", styles.stat)}
                        style={stagger(index)}
                    >
                        <span className={cn(styles.statIcon, tone)} aria-hidden>
                            <Icon />
                        </span>
                        <span className={cn(styles.statValue, tone)}>
                            <AnimatedNumber value={value} />
                        </span>
                        <span className={styles.statLabel}>{label}</span>
                    </div>
                ))}
            </div>

            <section className="card">
                <m.div
                    className={cn(
                        styles.drop,
                        dragging && styles.dragging,
                        running && styles.dropDisabled,
                    )}
                    animate={{ scale: dragging ? 1.015 : 1 }}
                    transition={spring.snappy}
                    onDragOver={(e) => {
                        e.preventDefault();
                        if (!running) setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={onDrop}
                    onClick={() => !running && inputRef.current?.click()}
                    onKeyDown={(e) => {
                        if (!running && (e.key === "Enter" || e.key === " "))
                            inputRef.current?.click();
                    }}
                    role="button"
                    tabIndex={running ? -1 : 0}
                    aria-disabled={running}
                >
                    <div className={styles.dropIcon}>
                        <FileSpreadsheet size={32} strokeWidth={1.6} aria-hidden />
                        <span className={styles.uploadIcon}>
                            <Upload size={15} aria-hidden />
                        </span>
                    </div>

                    <Typography type="body" className={styles.dropTitle}>
                        {fileName ? fileName : t("assign.answers.dropTitle")}
                    </Typography>

                    <Typography type="body" className={styles.dropDescription}>
                        {fileName
                            ? t("assign.answers.dropReplace")
                            : t("assign.answers.dropHint")}
                    </Typography>

                    <span className={styles.dropFormat}>XLSX · XLS</span>

                    <input
                        ref={inputRef}
                        type="file"
                        accept=".xlsx,.xls"
                        hidden
                        onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFile(f);
                            e.target.value = "";
                        }}
                    />
                </m.div>
                <FormError>{error && t(error)}</FormError>
            </section>

            {answers.length > 0 && (
                <m.section className="card" {...fadeIn}>
                    <div className={styles.toolbar}>
                        <SearchInput
                            className={styles.search}
                            placeholder={t("assign.answers.search")}
                            label={t("assign.answers.search")}
                            value={search}
                            onChange={setSearch}
                        />
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={handleDownload}
                            disabled={running}
                        >
                            <Download size={16} aria-hidden />
                            {t("assign.answers.downloadJson")}
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            onClick={writeToDb}
                            disabled={running}
                            aria-busy={running}
                        >
                            {running
                                ? (
                                        <span className="spinner" aria-hidden />
                                    )
                                : (
                                        <Database size={16} aria-hidden />
                                    )}
                            {running
                                ? t("assign.answers.writing", {
                                        done: progress.done,
                                        total: progress.total,
                                    })
                                : t("assign.answers.writeDb")}
                        </Button>
                    </div>

                    {(running || progress.done > 0) && (
                        <Progress done={progress.done} total={progress.total} />
                    )}

                    <FormError>
                        {denied && t("assign.answers.denied")}
                    </FormError>

                    <AnswersTable rows={rows} statuses={statuses} />
                    <Typography type="body" className={styles.foot}>
                        {t("assign.answers.shown", {
                            shown: rows.length,
                            total: answers.length,
                        })}
                    </Typography>
                </m.section>
            )}
        </div>
    );
}
