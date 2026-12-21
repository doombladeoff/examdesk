"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/client";
import styles from "./student-profile.module.css";

type ExamStatus = { active: boolean; name: string };
type Availability = ExamStatus & { canOpen: boolean };
const Context = createContext<Availability>({ active: false, name: "", canOpen: false });

export function ExamAvailability({ initial, assignedName, children }: { initial: ExamStatus; assignedName?: string | null; children: ReactNode }) {
  const [status, setStatus] = useState(initial);
  const lastName = useRef(initial.name);
  const router = useRouter();
  useEffect(() => {
    let live = true;
    let inFlight = false;
    const controller = new AbortController();
    const refresh = async () => {
      if (document.visibilityState === "hidden" || inFlight) return;
      inFlight = true;
      try {
        const res = await fetch("/api/exam/status", { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error();
        const next = await res.json() as ExamStatus;
        if (live && next.name !== lastName.current) {
          lastName.current = next.name;
          router.refresh();
        }
        if (live) setStatus(next);
      } catch {
        if (live) setStatus((prev) => ({ ...prev, active: false }));
      } finally {
        inFlight = false;
      }
    };
    const onVisibility = () => { if (document.visibilityState === "visible") void refresh(); };
    void refresh();
    const timer = setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      live = false;
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router]);
  const available = { ...status, canOpen: status.active && !!assignedName && assignedName === status.name };
  return <Context value={available}>{children}</Context>;
}

export function useExamAvailability() {
  return useContext(Context);
}

export function StudentExamStatus({ assignedName }: { assignedName?: string | null }) {
  const { active, name } = useExamAvailability();
  const { t } = useI18n();
  return (
    <div className={styles.examStatus} role="status" data-active={active}>
      <strong>{name || assignedName || t("home.examTitle")}</strong>
      <span><i aria-hidden />{active ? t("home.examActive") : t("home.examInactive")}</span>
    </div>
  );
}

export function ExternalTicketLink({ href }: { href: string }) {
  const { canOpen } = useExamAvailability();
  const { t } = useI18n();
  return (
    <a className="btn btn-primary" href={canOpen ? href : undefined}
      aria-disabled={!canOpen} target="_blank" rel="noopener noreferrer">
      {t("profile.ticket.open")}
    </a>
  );
}
