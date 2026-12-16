"use client";

import { useState, useTransition } from "react";
import { addTickets } from "./ticket-actions";
import { MAX_TICKETS } from "./constants";

export function AddTickets() {
  const [countText, setCountText] = useState("1");
  const [values, setValues] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const parsed = parseInt(countText, 10);
  const count = Number.isNaN(parsed) ? 1 : Math.min(Math.max(parsed, 1), MAX_TICKETS);

  // Если уменьшить количество, а потом увеличить, введённые ссылки сохраняются
  const fields = Array.from({ length: count }, (_, i) => values[i] ?? "");

  function setValue(index: number, value: string) {
    setValues((prev) => {
      const next = [...prev];
      while (next.length <= index) next.push("");
      next[index] = value;
      return next;
    });

    setFieldErrors((prev) => {
      if (!(index in prev)) return prev;
      const next = { ...prev };
      delete next[index];
      return next;
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    // Быстрая проверка в браузере, окончательная выполняется на сервере
    const clientErrors: Record<number, string> = {};
    fields.forEach((value, i) => {
      if (!value.trim()) clientErrors[i] = "Введите ссылку.";
    });
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setError("Заполните все поля или уменьшите количество билетов.");
      return;
    }
    setFieldErrors({});

    startTransition(async () => {
      try {
        const result = await addTickets(fields);

        if (result.ok) {
          setValues([]);
          setSuccess(
            result.existing > 0
              ? `Добавлено билетов: ${result.added}. Уже были в базе: ${result.existing}.`
              : `Добавлено билетов: ${result.added}.`,
          );
        } else {
          setError(result.error);
          setFieldErrors(result.fieldErrors ?? {});
        }
      } catch {
        setError("Не удалось сохранить билеты. Попробуйте ещё раз.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="count-row">
        <label htmlFor="ticket-count">Сколько билетов добавить (от 1 до {MAX_TICKETS})</label>
        <input
          id="ticket-count"
          className="input input-count"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_TICKETS}
          value={countText}
          disabled={pending}
          onChange={(e) => setCountText(e.target.value)}
          onBlur={() => setCountText(String(count))}
        />
      </div>

      <div className="ticket-fields">
        {fields.map((value, i) => (
          <div className="field" key={i}>
            <label htmlFor={`ticket-${i}`}>Ссылка на билет {i + 1}</label>
            <input
              id={`ticket-${i}`}
              className="input"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://"
              value={value}
              disabled={pending}
              aria-invalid={i in fieldErrors}
              aria-describedby={i in fieldErrors ? `ticket-${i}-error` : undefined}
              onChange={(e) => setValue(i, e.target.value)}
            />
            {i in fieldErrors && (
              <p className="field-error" id={`ticket-${i}-error`}>
                {fieldErrors[i]}
              </p>
            )}
          </div>
        ))}
      </div>

      <button className="primary-btn" type="submit" disabled={pending}>
        {pending ? "Добавляем…" : "Добавить билеты"}
      </button>

      <p className="form-error" role="alert">
        {error}
      </p>
      <p className="form-success" role="status">
        {success}
      </p>
    </form>
  );
}
