"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { Link2, ListPlus, Send, Ticket } from "lucide-react";
import * as m from "motion/react-m";
import { saveTicketUrls } from "@/app/(pages)/admin/tickets/actions";
import { Collapse } from "@/components/ui/collapse";
import { FormError } from "@/components/ui/form-error";
import { Progress } from "@/components/ui/progress";
import type { TicketStatus } from "@/types/ticket";
import { cn } from "@/utils/cn";
import { fadeIn } from "@/utils/motion";
import { STATUS_ICON, badgeClass } from "@/utils/status";
import { isValidUrl } from "@/utils/url";
import styles from "./TicketLinks.module.css";

const MAX_TICKETS = 200;

export function TicketLinksForm() {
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
  return (
    <section className={cn("card", styles.root)}>
      <div>
        <h2 className={styles.heading}>
          <span className={styles.headingIcon} aria-hidden>
            <Link2 />
          </span>
          Ссылки на билеты
        </h2>
        <p className={cn("lead", styles.subtitle)}>
          Укажите, сколько всего билетов, и вставьте ссылку для каждого.
          Студентам с таким номером билета будет добавлено поле ticketUrl.
        </p>
      </div>

      <form className={styles.create} onSubmit={createFields}>
        <label className={cn("field", styles.count)}>
          Количество билетов
          <input
            className="input"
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
        <button className="btn btn-secondary" disabled={running}>
          <ListPlus size={16} aria-hidden />
          Создать поля
        </button>
      </form>

      <FormError>{formError}</FormError>

      <AnimatePresence initial={false}>
        {count > 0 && (
          <Collapse key="fields">
            <div className={styles.list}>
              {urls.map((url, i) => {
                const n = i + 1;
                const st = statuses[n];
                const StatusIcon = st ? STATUS_ICON[st.state] : null;
                return (
                  <div className={styles.row} key={n}>
                    <span className={styles.ticket}>
                      <Ticket size={16} aria-hidden />
                      Билет {n}
                    </span>
                    <input
                      className="input"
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
                      {st && (
                        <m.span className={badgeClass(st.state)} {...fadeIn}>
                          {StatusIcon && <StatusIcon aria-hidden />}
                          {st.state === "ok" && `Обновлено: ${st.count}`}
                          {st.state === "missing" && "Студентов нет"}
                          {st.state === "error" && `Ошибка: ${st.msg}`}
                        </m.span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>

            {(running || progress.done > 0) && (
              <Progress done={progress.done} total={progress.total} />
            )}

            <FormError>
              {denied &&
                "Сервер отказал в записи: нет прав администратора или сессия истекла."}
            </FormError>

            <div className={styles.footer}>
              <span className={styles.summary}>
                {!running && progress.done > 0
                  ? `Студентов обновлено: ${updatedUsers}`
                  : ""}
              </span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={send}
                disabled={running}
                aria-busy={running}
              >
                {running ? (
                  <span className="spinner" aria-hidden />
                ) : (
                  <Send size={16} aria-hidden />
                )}
                {running
                  ? `Отправляю ${progress.done} из ${progress.total}`
                  : "Отправить билеты"}
              </button>
            </div>
          </Collapse>
        )}
      </AnimatePresence>
    </section>
  );
}
