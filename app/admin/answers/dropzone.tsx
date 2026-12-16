"use client";

import { useState, useTransition } from "react";
import { importTickets, type ImportResult } from "./actions";

const MAX_SIZE = 10 * 1024 * 1024;
const LIST_LIMIT = 30;

type Success = Extract<ImportResult, { ok: true }>;

function validate(file: File): string | null {
  if (!file.name.toLowerCase().endsWith(".xlsx"))
    return "Нужен файл в формате .xlsx.";
  if (file.size === 0) return "Файл пустой.";
  if (file.size > MAX_SIZE) return "Файл больше 10 МБ.";
  return null;
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} КБ`
    : `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
}

export function AnswersDropzone() {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Success | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, startTransition] = useTransition();

  function pick(files: FileList | null) {
    const picked = files?.[0];
    if (!picked) return;

    setResult(null);
    const problem = validate(picked);
    if (problem) {
      setFile(null);
      setError(problem);
      return;
    }
    setError(null);
    setFile(picked);
  }

  function reset() {
    setFile(null);
    setResult(null);
    setError(null);
  }

  function submit() {
    if (!file) return;
    if (!window.confirm(`Обновить данные студентов из файла «${file.name}»?`))
      return;

    const body = new FormData();
    body.append("file", file);

    startTransition(async () => {
      try {
        const res = await importTickets(body);
        if (res.ok) {
          setResult(res);
          setError(null);
          setFile(null);
        } else {
          setResult(null);
          setError(res.error);
        }
      } catch {
        setResult(null);
        setError("Не удалось отправить файл. Попробуйте ещё раз.");
      }
    });
  }

  return (
    <>
      <label
        className="dropzone"
        data-dragging={dragging}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node))
            setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!pending) pick(e.dataTransfer.files);
        }}
      >
        <input
          className="sr-only"
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          disabled={pending}
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = ""; // чтобы тот же файл можно было выбрать повторно
          }}
        />
        <strong>Перетащите файл .xlsx сюда</strong>
        <span>или нажмите, чтобы выбрать. До 10 МБ.</span>
        <span>Колонки: email, ticketChoise, ticketNumber.</span>
      </label>

      {file && (
        <div className="file-row">
          <div>
            <div className="file-name">{file.name}</div>
            <div className="muted">{formatSize(file.size)}</div>
          </div>
          <div className="file-actions">
            <button className="primary-btn" onClick={submit} disabled={pending}>
              {pending ? "Обновляем…" : "Обновить базу"}
            </button>
            <button className="ghost-btn" onClick={reset} disabled={pending}>
              Убрать
            </button>
          </div>
        </div>
      )}

      <p className="form-error" role="alert">
        {error}
      </p>

      {result && (
        <div className="result" aria-live="polite">
          <h2>Готово: {result.fileName}</h2>

          <p>
            Обновлено студентов: <strong>{result.updated}</strong>
          </p>

          {result.duplicates > 0 && (
            <p className="muted">
              Повторяющихся email в файле: {result.duplicates}. Использована
              последняя строка.
            </p>
          )}

          {result.notFound.length > 0 && (
            <section>
              <h3>Не найдены в базе ({result.notFound.length})</h3>
              <ul className="report-list">
                {result.notFound.slice(0, LIST_LIMIT).map((student) => (
                  <li key={student.email}>
                    {student.name ? `${student.name}, ${student.email}` : student.email}
                  </li>
                ))}
              </ul>
              {result.notFound.length > LIST_LIMIT && (
                <p className="muted">
                  …и ещё {result.notFound.length - LIST_LIMIT}.
                </p>
              )}
            </section>
          )}

          {result.invalid.length > 0 && (
            <section>
              <h3>Пропущенные строки ({result.invalid.length})</h3>
              <ul className="report-list">
                {result.invalid.slice(0, LIST_LIMIT).map((item) => (
                  <li key={item.row}>
                    Строка {item.row}: {item.reason}
                  </li>
                ))}
              </ul>
              {result.invalid.length > LIST_LIMIT && (
                <p className="muted">
                  …и ещё {result.invalid.length - LIST_LIMIT}.
                </p>
              )}
            </section>
          )}
        </div>
      )}
    </>
  );
}
