"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { ChevronDown, ChevronRight, MonitorOff, Trash2 } from "lucide-react";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/client";
import type { LeaveEvent } from "@/types/leave-event";
import { formatDateTimeLocal, formatRelative } from "@/utils/date";
import { getInitials } from "@/utils/name";
import { useLeaveFeed } from "./leave-store";
import styles from "./leave-events-list.module.css";

/** Время для подписей «5 минут назад»: обновляется само, не только при новом событии. */
function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Журнал переключений окон на главной странице администратора: новые сверху. */
export function LeaveEventsList() {
  const { t } = useI18n();
  const { status, events } = useLeaveFeed();
  const now = useNow(30_000);
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const panelId = useId();
  const titleId = useId();

  return (
    <section className={styles.panel} aria-labelledby={titleId}>
      <h2 className={styles.heading}>
        <button
          type="button"
          className={styles.head}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
        >
          <span className={styles.headIcon} aria-hidden>
            <MonitorOff />
          </span>
          <span className={styles.headText}>
            <span id={titleId} className={styles.title}>{t("shell.alerts.listTitle")}</span>
            <span className={styles.hint}>{t("shell.alerts.listHint")}</span>
          </span>
          {events.length > 0 && <span className={styles.count}>{events.length}</span>}
          <ChevronDown className={styles.chevron} aria-hidden />
        </button>
      </h2>

      <div id={panelId} hidden={!open}>
        {events.length > 0 && (
          <div className={styles.actions}>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 size={16} aria-hidden />
              {t("shell.alerts.clearLog")}
            </button>
          </div>
        )}
        {events.length === 0 ? (
          <p className={styles.state} role="status">
            {status === "error"
              ? t("shell.alerts.listError")
              : status === "ready"
                ? t("shell.alerts.listEmpty")
                : t("shell.alerts.listLoading")}
          </p>
        ) : (
          <ol className={styles.list}>
            {events.map((event) => (
              <Row key={event.id} event={event} now={now} />
            ))}
          </ol>
        )}
      </div>
      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={t("shell.alerts.clearTitle")}
        description={t("shell.alerts.clearDescription")}
      >
        <DialogActions>
          <button type="button" className="btn btn-secondary" data-autofocus onClick={() => setConfirmOpen(false)}>
            {t("common.cancel")}
          </button>
          <button type="button" className="btn btn-danger-fill" onClick={() => setConfirmOpen(false)}>
            <Trash2 size={16} aria-hidden />
            {t("shell.alerts.clearLog")}
          </button>
        </DialogActions>
      </Dialog>
    </section>
  );
}

function Row({ event, now }: { event: LeaveEvent; now: number }) {
  const { t, locale } = useI18n();
  const name = event.name || t("shell.alerts.unnamed");

  return (
    <li className={styles.row}>
      <span className={styles.chip} aria-hidden>
        {getInitials(event.name, event.email)}
      </span>

      <div className={styles.who}>
        <Link
          href={`/admin/students/${encodeURIComponent(event.studentId)}`}
          prefetch={false}
          className={styles.name}
          title={t("shell.alerts.openStudent")}
        >
          {name}
        </Link>
        <p className={styles.sub}>
          <span>{event.email || "—"}</span>
        </p>
        <p className={styles.reason}>{t(`shell.alerts.reasons.${event.reason}`)}</p>
      </div>

      <div className={styles.when}>
        <time dateTime={event.at} className={styles.time}>
          {formatDateTimeLocal(event.at, locale)}
        </time>
        <span className={styles.ago}>
          {formatRelative(event.at, locale, t("common.justNow"), now)}
        </span>
      </div>
      <ChevronRight className={styles.rowArrow} aria-hidden />
    </li>
  );
}
