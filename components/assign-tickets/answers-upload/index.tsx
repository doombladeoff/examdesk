"use client";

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
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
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
        setError("Нужен файл .xlsx. Выберите другой файл.");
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
          setError("В файле не нашлось строк с нужными колонками.");
          return;
        }
        setFileName(file.name);
        setAnswers(result);
        setStatuses({});
        setDenied(false);
        setSearch("");
      } catch {
        setError("Не удалось прочитать файл. Проверьте, что он не повреждён.");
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
      } catch {
        const failed: Record<number, Status> = {};
        chunk.forEach((_, k) => {
          failed[start + k] = { state: "error", msg: "network" };
        });
        setStatuses((s) => ({ ...s, ...failed }));
        done += chunk.length;
        setProgress({ done, total });
        continue;
      }

      if (!res.ok) {
        if (res.reason === "unauthorized") setDenied(true);
        else setError("Сервер отклонил запрос.");
        break;
      }

      const patch: Record<number, Status> = {};
      res.statuses.forEach((st, k) => {
        patch[start + k] = st;
      });
      setStatuses((s) => ({ ...s, ...patch }));
      done += chunk.length;
      setProgress({ done, total });
    }

    setRunning(false);
  };
  const stats = useMemo(() => {
    const v = Object.values(statuses);
    return {
      ok: v.filter((s) => s.state === "ok").length,
      missing: v.filter((s) => s.state === "missing").length,
      error: v.filter((s) => s.state === "error").length,
    };
  }, [statuses]);

  const rows = useMemo(() => {
    const tokens = tokenize(search);
    return answers
      .map((a, i) => ({ a, i }))
      .filter(({ a }) => matchesTokens(a.email, tokens));
  }, [answers, search]);

  const statItems = [
    { label: "Записей в файле", value: answers.length, tone: "", icon: FileText },
    {
      label: "Обновлено в базе",
      value: stats.ok,
      tone: styles.ok,
      icon: CircleCheck,
    },
    {
      label: "Не найдено по почте",
      value: stats.missing,
      tone: styles.warn,
      icon: UserX,
    },
    {
      label: "Ошибки записи",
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

          <p className={styles.dropTitle}>
            {fileName ? fileName : "Загрузить Excel-файл"}
          </p>

          <p className={styles.dropDescription}>
            {fileName
              ? "Перетащите другой файл, чтобы заменить"
              : "Перетащите файл .xlsx сюда или нажмите, чтобы выбрать"}
          </p>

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
        <FormError>{error}</FormError>
      </section>

      {answers.length > 0 && (
        <m.section className="card" {...fadeIn}>
          <div className={styles.toolbar}>
            <SearchInput
              className={styles.search}
              placeholder="Поиск по почте"
              label="Поиск по почте"
              value={search}
              onChange={setSearch}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleDownload}
              disabled={running}
            >
              <Download size={16} aria-hidden />
              Скачать JSON
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={writeToDb}
              disabled={running}
              aria-busy={running}
            >
              {running ? (
                <span className="spinner" aria-hidden />
              ) : (
                <Database size={16} aria-hidden />
              )}
              {running
                ? `Записываю ${progress.done} из ${progress.total}`
                : "Добавить в базу"}
            </button>
          </div>

          {(running || progress.done > 0) && (
            <Progress done={progress.done} total={progress.total} />
          )}

          <FormError>
            {denied &&
              "Firestore запретил запись: у вашей учётной записи нет прав администратора. Проверьте правила базы. Обработка остановлена."}
          </FormError>

          <AnswersTable rows={rows} statuses={statuses} />
          <p className={styles.foot}>
            Показано {rows.length} из {answers.length}
          </p>
        </m.section>
      )}
    </div>
  );
}
