"use client";

import { useState } from "react";
import styles from "./TicketLinks.module.css";
import {
  saveTicketUrls,
  type TicketStatus,
} from "@/app/admin/answers/ticket-actions";

const MAX_TICKETS = 200;

function isValidUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export default function TicketLinks() {
  const [countInput, setCountInput] = useState("");
  const [count, setCount] = useState(0);
  const [urls, setUrls] = useState<string[]>([]); // urls[0] — билет 1
  const [invalid, setInvalid] = useState<number[]>([]);
  const [statuses, setStatuses] = useState<Record<number, TicketStatus>>({});
  const [formError, setFormError] = useState("");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [denied, setDenied] = useState(false);

  const createFields = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(countInput);
    if (!Number.isInteger(n) || n < 1 || n > MAX_TICKETS) {
      return setFormError(`Введите целое число от 1 до ${MAX_TICKETS}.`);
    }
    setFormError("");
    setCount(n);
    // уже введённые ссылки сохраняем
    setUrls((prev) => Array.from({ length: n }, (_, i) => prev[i] ?? ""));
    setInvalid([]);
    setStatuses({});
    setDenied(false);
    setProgress({ done: 0, total: 0 });
  };

  const setUrl = (i: number, value: string) => {
    setUrls((prev) => prev.map((u, idx) => (idx === i ? value : u)));
    setInvalid((prev) => prev.filter((n) => n !== i + 1));
  };

  // Отправляем все ссылки в server action: он ищет студентов по ticketNumber
  // и дописывает ticketUrl через Admin SDK
  const send = async () => {
    if (running) return;
    const tasks = urls
      .map((u, i) => ({ n: i + 1, url: u.trim() }))
      .filter((t) => t.url);

    if (!tasks.length) {
      return setFormError("Укажите ссылку хотя бы для одного билета.");
    }
    const bad = tasks.filter((t) => !isValidUrl(t.url)).map((t) => t.n);
    if (bad.length) {
      setInvalid(bad);
      return setFormError(
        `Проверьте ссылки у билетов: ${bad.join(", ")}. Нужен адрес вида https://...`,
      );
    }

    setFormError("");
    setInvalid([]);
    setDenied(false);
    setStatuses({});
    setRunning(true);
    setProgress({ done: 0, total: tasks.length });

    try {
      const res = await saveTicketUrls(tasks);
      if (!res.ok) {
        if (res.reason === "unauthorized") setDenied(true);
        else setFormError("Сервер отклонил запрос. Проверьте ссылки.");
        return;
      }
      setStatuses(res.statuses);
      setProgress({ done: tasks.length, total: tasks.length });
    } catch {
      setFormError("Не удалось связаться с сервером. Попробуйте ещё раз.");
    } finally {
      setRunning(false);
    }
  };

  const updatedUsers = Object.values(statuses).reduce(
    (sum, s) => sum + (s.count ?? 0),
    0,
  );
  const percent = progress.total
    ? Math.round((progress.done / progress.total) * 100)
    : 0;

  return (
    <section className={styles.card}>
      <h2 className={styles.heading}>Ссылки на билеты</h2>
      <p className={styles.subtitle}>
        Укажите, сколько всего билетов, и вставьте ссылку для каждого. Студентам
        с таким номером билета будет добавлено поле ticketUrl.
      </p>

      <form className={styles.create} onSubmit={createFields}>
        <label className={styles.field}>
          Количество билетов
          <input
            className={styles.input}
            type="number"
            min={1}
            max={MAX_TICKETS}
            step={1}
            required
            value={countInput}
            onChange={(e) => setCountInput(e.target.value)}
            disabled={running}
          />
        </label>
        <button className={styles.ghost} disabled={running}>
          Создать поля
        </button>
      </form>

      {formError && <p className={styles.error}>{formError}</p>}

      {count > 0 && (
        <>
          <div className={styles.list}>
            {urls.map((url, i) => {
              const n = i + 1;
              const st = statuses[n];
              return (
                <div className={styles.row} key={n}>
                  <span className={styles.ticket}>Билет {n}</span>
                  <input
                    className={`${styles.input} ${
                      invalid.includes(n) ? styles.invalid : ""
                    }`}
                    type="url"
                    inputMode="url"
                    placeholder="https://..."
                    aria-label={`Ссылка для билета ${n}`}
                    aria-invalid={invalid.includes(n)}
                    value={url}
                    onChange={(e) => setUrl(i, e.target.value)}
                    disabled={running}
                  />
                  <span className={styles.status}>
                    {st?.state === "ok" && (
                      <span className={`${styles.badge} ${styles.st_ok}`}>
                        Обновлено: {st.count}
                      </span>
                    )}
                    {st?.state === "missing" && (
                      <span className={`${styles.badge} ${styles.st_missing}`}>
                        Студентов нет
                      </span>
                    )}
                    {st?.state === "error" && (
                      <span className={`${styles.badge} ${styles.st_error}`}>
                        Ошибка: {st.msg}
                      </span>
                    )}
                  </span>
                </div>
              );
            })}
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
              Сервер отказал в записи: нет прав администратора или сессия
              истекла.
            </p>
          )}

          <div className={styles.footer}>
            <span className={styles.summary}>
              {!running && progress.done > 0
                ? `Студентов обновлено: ${updatedUsers}`
                : ""}
            </span>
            <button
              className={styles.button}
              onClick={send}
              disabled={running}
              aria-busy={running}
            >
              {running && <span className={styles.spinner} aria-hidden />}
              {running
                ? `Отправляю ${progress.done} из ${progress.total}`
                : "Отправить билеты"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
