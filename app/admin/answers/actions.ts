"use server";

import { getSession } from "@/lib/session";
import { getIsAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase/firebase-admin";
import type { Answer, Status } from "./types";

const CONCURRENCY = 5;
const MAX_CHUNK = 100;

export type WriteResult =
  | { ok: true; statuses: Status[] }
  | { ok: false; reason: "unauthorized" | "bad_request" };

async function assertAdmin(): Promise<boolean> {
  const session = await getSession();
  if (!session) return false;
  return getIsAdmin(session.uid);
}

export async function writeAnswersChunk(chunk: Answer[]): Promise<WriteResult> {
  if (!(await assertAdmin())) return { ok: false, reason: "unauthorized" };

  if (!Array.isArray(chunk) || chunk.length > MAX_CHUNK) {
    return { ok: false, reason: "bad_request" };
  }

  const db = adminDb();
  const statuses: Status[] = new Array(chunk.length);
  let cursor = 0;

  const worker = async () => {
    while (true) {
      const i = cursor++;
      if (i >= chunk.length) return;
      const rec = chunk[i];
      const email = String(rec?.email ?? "")
        .trim()
        .toLowerCase();
      const choice = String(rec?.choice ?? "");

      if (!email || !choice) {
        statuses[i] = { state: "skipped", msg: "Нет почты или выбора билета" };
        continue;
      }

      try {
        const snap = await db
          .collection("users")
          .where("email", "==", email)
          .get();

        if (snap.empty) {
          statuses[i] = { state: "missing" };
          continue;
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
        statuses[i] = {
          state: "error",
          msg:
            (err as { code?: string | number }).code?.toString() ?? "unknown",
        };
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, chunk.length) }, worker),
  );

  return { ok: true, statuses };
}
