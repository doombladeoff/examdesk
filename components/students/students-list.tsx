"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import {
  ChevronRight,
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
import { EmptyState } from "@/components/ui/empty-state";
import type { StudentListItem } from "@/types/student";
import { cn } from "@/utils/cn";
import { formatDateTime } from "@/utils/date";
import { getInitials } from "@/utils/name";
import { matchesTokens, tokenize } from "@/utils/search";
import styles from "./students-list.module.css";

/** Список студентов с поиском. Строка ведёт на страницу студента. */
export function StudentsList({ students }: { students: StudentListItem[] }) {
  const [query, setQuery] = useState("");
  // Ввод остаётся отзывчивым, даже если список большой
  const deferred = useDeferredValue(query);

  const filtered = useMemo(() => {
    const tokens = tokenize(deferred);
    if (!tokens.length) return students;

    return students.filter((s) =>
      matchesTokens(`${s.name} ${s.email} ${s.group}`, tokens),
    );
  }, [students, deferred]);

  if (students.length === 0) {
    return (
      <section className="card">
        <EmptyState icon={Users} title="Студентов пока нет">
          В коллекции users пока нет документов.
        </EmptyState>
      </section>
    );
  }

  const withGroup = students.filter((s) => s.group).length;
  const searching = deferred.trim().length > 0;

  return (
    <section className="card card-flush fade-in">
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
            className={cn("input", styles.searchInput)}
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

      <div className={styles.results}>
        {filtered.length === 0 ? (
          <EmptyState icon={SearchX} title="Ничего не найдено">
            По запросу «{deferred.trim()}» нет совпадений.
          </EmptyState>
        ) : (
          <div className={styles.wrap}>
            <table className={cn("table", styles.table)}>
              <colgroup>
                <col className={styles.colName} />
                <col className={styles.colEmail} />
                <col className={styles.colGroup} />
                <col className={styles.colLogin} />
                <col className={styles.colGo} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">
                    <span className={cn("eyebrow", styles.th)}>
                      <User aria-hidden /> Студент
                    </span>
                  </th>
                  <th scope="col">
                    <span className={cn("eyebrow", styles.th)}>
                      <Mail aria-hidden /> Email
                    </span>
                  </th>
                  <th scope="col">
                    <span className={cn("eyebrow", styles.th)}>
                      <GraduationCap aria-hidden /> Группа
                    </span>
                  </th>
                  <th scope="col">
                    <span className={cn("eyebrow", styles.th)}>
                      <Clock aria-hidden /> Последний вход
                    </span>
                  </th>
                  <th scope="col">
                    <span className="sr-only">Открыть</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <StudentRow key={s.id} student={s} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function StudentRow({ student: s }: { student: StudentListItem }) {
  return (
    <tr className={styles.row}>
      <td>
        <div className={styles.person}>
          <span className={styles.avatar} aria-hidden>
            {getInitials(s.name, s.email)}
          </span>

          <Link
            href={`/admin/students/${encodeURIComponent(s.id)}`}
            className={styles.rowLink}
            prefetch={false}
          >
            {s.name || s.email || "Без имени"}
          </Link>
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
          <span className="badge badge-ok">{s.group}</span>
        ) : (
          <span className={styles.muted}>—</span>
        )}
      </td>

      <td>
        {s.lastLoginAt ? (
          <time className={styles.time} dateTime={s.lastLoginAt}>
            {formatDateTime(s.lastLoginAt)}
          </time>
        ) : (
          <span className={styles.never}>
            <UserX aria-hidden /> Не входил
          </span>
        )}
      </td>

      <td className={styles.go} aria-hidden>
        <ChevronRight />
      </td>
    </tr>
  );
}
