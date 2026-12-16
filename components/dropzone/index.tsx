"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import styles from "./dropzone.module.css";
import { writeAnswersChunk } from "@/app/admin/answers/actions";
import { Answer, Status } from "@/app/admin/answers/types";
import { FileSpreadsheet, Upload } from "lucide-react";
import { Table } from "./table";

const CHUNK_SIZE = 50;
export const STATUS_LABEL: Record<Status["state"], string> = {
  ok: "Обновлён",
  missing: "Не найден в базе",
  error: "Ошибка",
  skipped: "Пропущен",
} as const;

const norm = (s: unknown) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim();

// Находим значение колонки по имени, игнорируя лишние пробелы и регистр
function pick(row: Record<string, unknown>, ...names: string[]) {
  const keys = Object.keys(row);
  for (const n of names) {
    const k = keys.find((key) => norm(key).toLowerCase() === n.toLowerCase());
    if (k) return norm(row[k]);
  }
  return "";
}

function parseRows(rows: Record<string, unknown>[]): Answer[] {
  return rows
    .map((row) => {
      const surname = pick(row, "Прізвище");
      const firstName = pick(row, "Ім'я", "Ім’я");
      const choice = pick(row, "Вибір");
      const match = choice.match(/\d+/);
      return {
        name: [surname, firstName].filter(Boolean).join(" "),
        email: pick(row, "Електронна пошта"),
        group: pick(row, "Група", "Группа"),
        choice,
        ticketNumber: match ? Number(match[0]) : null,
      };
    })
    .filter((a) => a.name || a.email);
}

export function UploadContent() {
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
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer, { type: "array" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
          defval: "",
        });
        const result = parseRows(rows);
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

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(answers, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = (fileName.replace(/\.xlsx?$/i, "") || "answers") + ".json";
    a.click();
    URL.revokeObjectURL(url);
  };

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
    const q = search.trim().toLowerCase();
    return answers
      .map((a, i) => ({ a, i }))
      .filter(({ a }) => !q || a.email.toLowerCase().includes(q));
  }, [answers, search]);

  const percent = progress.total
    ? Math.round((progress.done / progress.total) * 100)
    : 0;

  return (
    <div>
      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.statValue}>{answers.length}</span>
          <span className={styles.statLabel}>Записей в файле</span>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statValue} ${styles.okText}`}>
            {stats.ok}
          </span>
          <span className={styles.statLabel}>Обновлено в базе</span>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statValue} ${styles.warnText}`}>
            {stats.missing}
          </span>
          <span className={styles.statLabel}>Не найдено по почте</span>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statValue} ${styles.errText}`}>
            {stats.error}
          </span>
          <span className={styles.statLabel}>Ошибки записи</span>
        </div>
      </div>

      <section className={styles.card}>
        <div
          className={`${styles.drop} ${dragging ? styles.dragging : ""} ${
            running ? styles.dropDisabled : ""
          }`}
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
            <FileSpreadsheet size={32} strokeWidth={1.6} />
            <span className={styles.uploadIcon}>
              <Upload size={15} />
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
        </div>
        {error && <p className={styles.error}>{error}</p>}
      </section>

      {answers.length > 0 && (
        <section className={styles.card}>
          <div className={styles.toolbar}>
            <input
              className={styles.search}
              type="search"
              placeholder="Поиск по почте"
              aria-label="Поиск по почте"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              className={styles.ghost}
              onClick={downloadJson}
              disabled={running}
            >
              Скачать JSON
            </button>
            <button
              className={styles.button}
              onClick={writeToDb}
              disabled={running}
              aria-busy={running}
            >
              {running && <span className={styles.spinner} aria-hidden />}
              {running
                ? `Записываю ${progress.done} из ${progress.total}`
                : "Добавить в базу"}
            </button>
          </div>

          {(running || progress.done > 0) && (
            <div className={styles.progressWrap}>
              <div
                className={styles.track}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
              >
                <div className={styles.fill} style={{ width: `${percent}%` }} />
              </div>
              <span className={styles.percent}>{percent}%</span>
            </div>
          )}

          {denied && (
            <p className={styles.error}>
              Firestore запретил запись: у вашей учётной записи нет прав
              администратора. Проверьте правила базы. Обработка остановлена.
            </p>
          )}

          <Table rows={rows} statuses={statuses} />
          <p className={styles.foot}>
            Показано {rows.length} из {answers.length}
          </p>
        </section>
      )}
    </div>
  );
}
