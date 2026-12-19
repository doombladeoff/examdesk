"use server";

import { adminDb } from "@/lib/firebase/admin-db";
import { errorCode, runPool } from "@/lib/pool";
import { getVerifiedSession } from "@/lib/session";
import type { Answer, Status } from "@/types/answer";
import type { TicketStatus, TicketTask, TicketsResult } from "@/types/ticket";
import { isValidUrl } from "@/utils/url";

const CONCURRENCY = 5;
const MAX_CHUNK = 100;
const MAX_TASKS = 200;

async function adminSession() {
  const session = await getVerifiedSession();
  return session?.isAdmin ? session : null;
}

/* Шаг 1: ответы из Excel */
export type WriteResult =
  | { ok: true; statuses: Status[] }
  | { ok: false; reason: "unauthorized" | "bad_request" };

export async function writeAnswersChunk(chunk: Answer[]): Promise<WriteResult> {
  if (!(await adminSession())) return { ok: false, reason: "unauthorized" };

  if (!Array.isArray(chunk) || chunk.length > MAX_CHUNK) {
    return { ok: false, reason: "bad_request" };
  }

  const db = adminDb();
  const statuses: Status[] = new Array(chunk.length);

  await runPool(chunk, CONCURRENCY, async (rec, i) => {
    const email = String(rec?.email ?? "")
      .trim()
      .toLowerCase();
    const choice = String(rec?.choice ?? "");

    if (!email || !choice) {
      statuses[i] = { state: "skipped", msg: "Нет почты или выбора билета" };
      return;
    }

    try {
      const snap = await db
        .collection("users")
        .where("email", "==", email)
        .get();

      if (snap.empty) {
        statuses[i] = { state: "missing" };
        return;
      }

      const ticketNumber =
        typeof rec.ticketNumber === "number" ? rec.ticketNumber : null;
      const name = String(rec.name ?? "");
      const group = String(rec.group ?? "").trim();

      await Promise.all(
        snap.docs.map((d) =>
          d.ref.update({
            choice,
            ticketNumber,
            // имя дописываем, только если в базе его ещё нет
            ...(name && !d.data().name ? { name } : {}),
            // пустую группу не пишем, чтобы не затереть существующую
            ...(group ? { group } : {}),
          }),
        ),
      );
      statuses[i] = { state: "ok" };
    } catch (err) {
      console.error("Ошибка записи для", email, err);
      statuses[i] = { state: "error", msg: errorCode(err) };
    }
  });

  return { ok: true, statuses };
}

/* Шаг 2: ссылки на билеты  */
export async function saveTicketUrls(
  tasks: TicketTask[],
): Promise<TicketsResult> {
  if (!(await adminSession())) return { ok: false, reason: "unauthorized" };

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

  await runPool(tasks, CONCURRENCY, async ({ n, url }) => {
    try {
      const snap = await db
        .collection("users")
        .where("ticketNumber", "==", n)
        .get();

      if (snap.empty) {
        statuses[n] = { state: "missing" };
        return;
      }

      await Promise.all(
        snap.docs.map((d) => d.ref.update({ ticketUrl: url.trim() })),
      );
      statuses[n] = { state: "ok", count: snap.size };
    } catch (err) {
      console.error("Ошибка записи ticketUrl для билета", n, err);
      statuses[n] = { state: "error", msg: errorCode(err) };
    }
  });

  return { ok: true, statuses };
}
