"use server";

import * as XLSX from "xlsx";
import { adminDb } from "@/lib/firebase-admin";
import { requireAdmin } from "@/lib/auth";

const MAX_SIZE = 10 * 1024 * 1024;
const MAX_ROWS = 5000;
const IN_LIMIT = 30; // максимум значений в запросе where(..., "in", [...])
const BATCH_LIMIT = 400; // максимум записей в одной пачке (лимит Firestore: 500)

type Column = "name" | "email" | "ticketChoise" | "ticketNumber";

const HEADERS: Record<string, Column> = {
  name: "name",
  имя: "name",
  email: "email",
  ticketchoise: "ticketChoise",
  ticketchoice: "ticketChoise",
  ticketnumber: "ticketNumber",
};

/** Объект, который собирается из одной строки файла */
type TicketRecord = {
  name: string;
  email: string;
  ticketChoise: string;
  ticketNumber: string | number;
};

export type ImportResult =
  | {
      ok: true;
      fileName: string;
      updated: number;
      notFound: { name: string; email: string }[];
      invalid: { row: number; reason: string }[];
      duplicates: number;
    }
  | { ok: false; error: string };

const normalize = (text: string) => text.trim().toLowerCase().replace(/[\s_-]/g, "");

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export async function importTickets(formData: FormData): Promise<ImportResult> {
  await requireAdmin(); // серверное действие это публичный POST, проверяем доступ внутри

  const file = formData.get("file");

  if (!(file instanceof File)) return { ok: false, error: "Файл не получен." };
  if (!file.name.toLowerCase().endsWith(".xlsx")) return { ok: false, error: "Нужен файл в формате .xlsx." };
  if (file.size === 0) return { ok: false, error: "Файл пустой." };
  if (file.size > MAX_SIZE) return { ok: false, error: "Файл больше 10 МБ." };

  const buffer = Buffer.from(await file.arrayBuffer());

  // xlsx это zip-архив: проверяем сигнатуру, а не только расширение
  if (buffer.subarray(0, 4).toString("hex") !== "504b0304") {
    return { ok: false, error: "Файл не похож на xlsx. Сохраните таблицу в Excel как .xlsx." };
  }

  // ---------- Файл → JSON ----------
  let json: Record<string, unknown>[];
  try {
    const workbook = XLSX.read(buffer, {
      type: "buffer",
      cellFormula: false,
      cellHTML: false,
      cellStyles: false,
    });

    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!sheet) return { ok: false, error: "В файле нет листов." };

    // Первая строка листа становится ключами объектов
    json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
      raw: true,
    });
  } catch {
    return { ok: false, error: "Не удалось прочитать файл. Возможно, он повреждён или защищён паролем." };
  }

  if (json.length === 0) return { ok: false, error: "В файле нет строк с данными." };
  if (json.length > MAX_ROWS) {
    return { ok: false, error: `В файле больше ${MAX_ROWS} строк. Разделите его на части.` };
  }

  // Находим реальные имена колонок (регистр и пробелы не важны)
  const keys: Partial<Record<Column, string>> = {};
  for (const key of Object.keys(json[0])) {
    const column = HEADERS[normalize(key)];
    if (column && !keys[column]) keys[column] = key;
  }

  if (!keys.email || !keys.ticketChoise || !keys.ticketNumber) {
    return {
      ok: false,
      error: "В первой строке первого листа должны быть заголовки: email, ticketChoise, ticketNumber (и name).",
    };
  }

  // ---------- Строка файла → объект { name, email, ticketChoise, ticketNumber } ----------
  const records = new Map<string, TicketRecord & { row: number }>();
  const invalid: { row: number; reason: string }[] = [];
  let duplicates = 0;

  json.forEach((item, index) => {
    const row = index + 2; // строка 1 это заголовки

    const name = keys.name ? String(item[keys.name] ?? "").trim() : "";
    const email = String(item[keys.email!] ?? "").trim().toLowerCase();
    const ticketChoise = String(item[keys.ticketChoise!] ?? "").trim();

    const rawNumber = item[keys.ticketNumber!];
    const ticketNumber: string | number =
      typeof rawNumber === "number" ? rawNumber : String(rawNumber ?? "").trim();

    if (!name && !email && !ticketChoise && ticketNumber === "") return; // пустая строка

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      invalid.push({ row, reason: "некорректный email" });
      return;
    }
    if (!ticketChoise) {
      invalid.push({ row, reason: "пустой ticketChoise" });
      return;
    }
    if (ticketNumber === "") {
      invalid.push({ row, reason: "пустой ticketNumber" });
      return;
    }

    if (records.has(email)) duplicates++; // при повторе берётся последняя строка
    records.set(email, { row, name, email, ticketChoise, ticketNumber });
  });

  if (records.size === 0) {
    return { ok: false, error: "В файле нет подходящих строк для обновления." };
  }

  // ---------- Поиск пользователей в users по email ----------
  const db = adminDb();
  const emails = [...records.keys()];

  const snaps = await Promise.all(
    chunk(emails, IN_LIMIT).map((part) =>
      db.collection("users").where("email", "in", part).select("email").get(),
    ),
  );

  const found = new Set<string>();
  const updates: { ref: FirebaseFirestore.DocumentReference; record: TicketRecord }[] = [];

  for (const snap of snaps) {
    for (const doc of snap.docs) {
      const email = String(doc.get("email") ?? "").toLowerCase();
      const record = records.get(email);
      if (!record) continue;
      found.add(email);
      updates.push({ ref: doc.ref, record });
    }
  }

  // ---------- Добавляем пользователям ticketChoise и ticketNumber ----------
  for (const part of chunk(updates, BATCH_LIMIT)) {
    const batch = db.batch();
    for (const { ref, record } of part) {
      batch.update(ref, {
        ticketChoise: record.ticketChoise,
        ticketNumber: record.ticketNumber,
      });
    }
    await batch.commit();
  }

  return {
    ok: true,
    fileName: file.name,
    updated: updates.length,
    notFound: emails
      .filter((email) => !found.has(email))
      .map((email) => ({ name: records.get(email)!.name, email })),
    invalid,
    duplicates,
  };
}
