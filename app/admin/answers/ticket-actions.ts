"use server";

import { getSession } from "@/lib/session";
import { getIsAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase/firebase-admin";

export type TicketTask = { n: number; url: string };

export type TicketStatus = {
  state: "ok" | "missing" | "error";
  count?: number;
  msg?: string;
};

export type TicketsResult =
  | { ok: true; statuses: Record<number, TicketStatus> }
  | { ok: false; reason: "unauthorized" | "bad_request" };

const CONCURRENCY = 5;
const MAX_TASKS = 200;

function isValidUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export async function saveTicketUrls(
  tasks: TicketTask[],
): Promise<TicketsResult> {
  // Проверка прав на каждый вызов: экшен можно дернуть напрямую по HTTP
  const session = await getSession();
  if (!session || !(await getIsAdmin(session.uid))) {
    return { ok: false, reason: "unauthorized" };
  }

  if (
    !Array.isArray(tasks) ||
    tasks.length > MAX_TASKS ||
    tasks.some(
      (t) =>
        !Number.isInteger(t?.n) ||
        t.n < 1 ||
        typeof t.url !== "string" ||
        !isValidUrl(t.url.trim()),
    )
  ) {
    return { ok: false, reason: "bad_request" };
  }

  const db = adminDb();
  const statuses: Record<number, TicketStatus> = {};
  let cursor = 0;

  const worker = async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= tasks.length) return;
      const { n, url } = tasks[idx];

      try {
        const snap = await db
          .collection("users")
          .where("ticketNumber", "==", n)
          .get();

        if (snap.empty) {
          statuses[n] = { state: "missing" };
          continue;
        }

        await Promise.all(
          snap.docs.map((d) => d.ref.update({ ticketUrl: url.trim() })),
        );
        statuses[n] = { state: "ok", count: snap.size };
      } catch (err) {
        console.error("Ошибка записи ticketUrl для билета", n, err);
        statuses[n] = {
          state: "error",
          msg:
            (err as { code?: string | number }).code?.toString() ?? "unknown",
        };
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, tasks.length) }, worker),
  );

  return { ok: true, statuses };
}
