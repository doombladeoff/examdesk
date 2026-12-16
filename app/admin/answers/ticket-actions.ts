"use server";

import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import { requireAdmin } from "@/lib/auth";
import { MAX_TICKETS } from "./constants";

export type AddTicketsResult =
  | { ok: true; added: number; existing: number }
  | { ok: false; error: string; fieldErrors?: Record<number, string> };

export async function addTickets(urls: string[]): Promise<AddTicketsResult> {
  const session = await requireAdmin(); // серверное действие это публичный POST, проверяем доступ внутри

  if (!Array.isArray(urls) || urls.length < 1 || urls.length > MAX_TICKETS) {
    return { ok: false, error: `Количество билетов: от 1 до ${MAX_TICKETS}.` };
  }

  const fieldErrors: Record<number, string> = {};
  const unique = new Map<string, number>(); // ссылка → индекс первого поля

  urls.forEach((raw, i) => {
    if (typeof raw !== "string") {
      fieldErrors[i] = "Некорректное значение.";
      return;
    }

    const value = raw.trim();
    if (!value) {
      fieldErrors[i] = "Введите ссылку.";
      return;
    }
    if (value.length > 2048) {
      fieldErrors[i] = "Ссылка длиннее 2048 символов.";
      return;
    }

    let url: URL;
    try {
      url = new URL(value);
    } catch {
      fieldErrors[i] = "Некорректная ссылка.";
      return;
    }

    // Только http(s): ссылки потом могут выводиться в href
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      fieldErrors[i] = "Ссылка должна начинаться с http:// или https://.";
      return;
    }

    const href = url.toString();
    if (unique.has(href)) {
      fieldErrors[i] = `Повторяет поле ${unique.get(href)! + 1}.`;
      return;
    }
    unique.set(href, i);
  });

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: "Исправьте отмеченные поля.", fieldErrors };
  }

  const db = adminDb();
  const collection = db.collection("tickets");

  // ID документа = хеш ссылки, поэтому одна и та же ссылка не создаст дубль
  const items = [...unique.keys()].map((url) => ({
    url,
    ref: collection.doc(createHash("sha256").update(url).digest("hex")),
  }));

  const snaps = await db.getAll(...items.map((item) => item.ref));
  const fresh = items.filter((_, i) => !snaps[i].exists);

  if (fresh.length > 0) {
    const batch = db.batch();
    for (const { url, ref } of fresh) {
      batch.set(ref, {
        url,
        createdAt: FieldValue.serverTimestamp(),
        createdBy: session.uid,
      });
    }
    await batch.commit();
  }

  return { ok: true, added: fresh.length, existing: items.length - fresh.length };
}
