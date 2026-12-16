"use client";

import { useDeferredValue, useMemo, useState } from "react";
import {
  Clock,
  GraduationCap,
  Mail,
  Search,
  SearchX,
  User,
  Users,
  UserX,
  X,
} from "lucide-react";
import type { Student } from "./types";
import styles from "./students.module.css";
import { ChevronDown, Ticket } from "lucide-react";

// UTC, как и раньше: одинаковый результат на сервере и в браузере
const formatter = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

function initials(name: string, email: string) {
  const source = name || email;
  return (
    source
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

export function StudentsView({ students }: { students: Student[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  // Ввод остаётся отзывчивым, даже если список большой
  const deferred = useDeferredValue(query);

  const filtered = useMemo(() => {
    const tokens = deferred.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return students;

    return students.filter((s) => {
      const haystack = `${s.name} ${s.email} ${s.group}`.toLowerCase();
      // каждое слово запроса должно встретиться где-то в строке
      return tokens.every((t) => haystack.includes(t));
    });
  }, [students, deferred]);

  const withGroup = students.filter((s) => s.group).length;
  const searching = deferred.trim().length > 0;

  if (students.length === 0) {
    return (
      <div className={styles.empty}>
        <Users aria-hidden />
        <p>В коллекции users пока нет документов.</p>
      </div>
    );
  }

  return (
    <section className={styles.tableContainer}>
      <div className={styles.toolbar}>
        <div className={styles.summary}>
          <span className={styles.chip}>
            <Users aria-hidden /> Всего: <b>{students.length}</b>
          </span>
          <span className={styles.chip}>
            <GraduationCap aria-hidden /> С группой: <b>{withGroup}</b>
          </span>
          {searching && (
            <span className={styles.chip}>
              <Search aria-hidden /> Найдено: <b>{filtered.length}</b>
            </span>
          )}
        </div>

        <div className={styles.search}>
          <Search className={styles.searchIcon} aria-hidden />
          <input
            className={styles.searchInput}
            type="search"
            placeholder="Поиск по имени, email или группе"
            aria-label="Поиск студентов"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className={styles.clear}
              onClick={() => setQuery("")}
              aria-label="Очистить поиск"
            >
              <X aria-hidden />
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className={styles.noResults} role="status">
          <SearchX aria-hidden />
          <p>По запросу «{deferred.trim()}» ничего не найдено.</p>
        </div>
      ) : (
        <div className={styles.wrap}>
          <table className={styles.table}>
            <colgroup>
              <col className={styles.colName} />
              <col className={styles.colEmail} />
              <col className={styles.colGroup} />
              <col className={styles.colLogin} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">
                  <span className={styles.th}>
                    <User aria-hidden /> Студент
                  </span>
                </th>
                <th scope="col">
                  <span className={styles.th}>
                    <Mail aria-hidden /> Email
                  </span>
                </th>
                <th scope="col">
                  <span className={styles.th}>
                    <GraduationCap aria-hidden /> Группа
                  </span>
                </th>
                <th scope="col">
                  <span className={styles.th}>
                    <Clock aria-hidden /> Последний вход
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const expanded = expandedId === s.id;

                return (
                  <>
                    <tr
                      key={s.id}
                      className={styles.studentRow}
                      onClick={() => setExpandedId(expanded ? null : s.id)}
                    >
                      <td>
                        <div className={styles.person}>
                          <span className={styles.avatar} aria-hidden>
                            {initials(s.name, s.email)}
                          </span>

                          {s.name ? (
                            <span className={styles.name}>{s.name}</span>
                          ) : (
                            <span className={styles.muted}>Без имени</span>
                          )}

                          {s.fake && (
                            <span className={styles.fakeTag}>тест</span>
                          )}

                          <ChevronDown
                            className={`${styles.expandIcon} ${
                              expanded ? styles.expandIconActive : ""
                            }`}
                            size={16}
                            aria-hidden
                          />
                        </div>
                      </td>

                      <td>
                        {s.email ? (
                          <span className={styles.email}>{s.email}</span>
                        ) : (
                          <span className={styles.muted}>—</span>
                        )}
                      </td>

                      <td>
                        {s.group ? (
                          <span className={styles.group}>{s.group}</span>
                        ) : (
                          <span className={styles.muted}>—</span>
                        )}
                      </td>

                      <td>
                        {s.lastLoginAt ? (
                          <time
                            className={styles.time}
                            dateTime={s.lastLoginAt}
                          >
                            {formatter.format(new Date(s.lastLoginAt))}
                          </time>
                        ) : (
                          <span className={styles.never}>
                            <UserX aria-hidden /> Не входил
                          </span>
                        )}
                      </td>
                    </tr>

                    {expanded && (
                      <tr key={`${s.id}-details`} className={styles.detailsRow}>
                        <td colSpan={4}>
                          <div className={styles.details}>
                            <div className={styles.detailsHeader}>
                              <Ticket size={18} aria-hidden />
                              <span>Билеты студента</span>
                            </div>

                            {s.ticketNumber !== null &&
                            s.ticketNumber !== undefined ? (
                              <div className={styles.ticketCard}>
                                {s.ticketUrl ? (
                                  <a
                                    href={s.ticketUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles.ticketChoice}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    Открыть {s.choice}
                                  </a>
                                ) : (
                                  <span className={styles.ticketChoice}>
                                    {s.choice || "Название билета не указано"}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <p className={styles.muted}>
                                У студента пока нет билетов.
                              </p>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
