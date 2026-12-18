import "server-only";
import { cache } from "react";
import type { DocumentData } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/firebase-admin";
import { toDate } from "@/utils/date";
import type { Student } from "@/types/student";

const FIELDS = [
  "name",
  "email",
  "group",
  "lastLoginAt",
  "ticketNumber",
  "choice",
  "ticketUrl",
] as const;

function toStudent(id: string, data: DocumentData): Student {
  return {
    id,
    name: typeof data.name === "string" ? data.name : "",
    email: typeof data.email === "string" ? data.email : "",
    group: typeof data.group === "string" ? data.group : "",
    lastLoginAt: toDate(data.lastLoginAt)?.toISOString() ?? null,
    ticketNumber:
      typeof data.ticketNumber === "number" ? data.ticketNumber : null,
    ticketUrl: typeof data.ticketUrl === "string" ? data.ticketUrl : null,
    choice: typeof data.choice === "string" ? data.choice : null,
  };
}

const lastLogin = (s: Student) =>
  s.lastLoginAt ? Date.parse(s.lastLoginAt) : 0;

/** Все студенты, свежие входы сверху. Один запрос на рендер. */
export const getStudents = cache(async (): Promise<Student[]> => {
  const snap = await adminDb()
    .collection("users")
    .select(...FIELDS)
    .get();

  return snap.docs
    .map((doc) => toStudent(doc.id, doc.data()))
    .sort((a, b) => lastLogin(b) - lastLogin(a));
});

/** Один студент по id документа. null, если не найден или id некорректен. */
export const getStudent = cache(async (id: string): Promise<Student | null> => {
  try {
    const doc = await adminDb().collection("users").doc(id).get();
    return doc.exists ? toStudent(doc.id, doc.data() ?? {}) : null;
  } catch {
    return null; // id с недопустимыми символами для пути Firestore
  }
});

/**
 * Данные самого пользователя для личного кабинета: по uid, затем по email
 * (документ мог быть создан при загрузке xlsx). Если документа ещё нет,
 * например при первом входе, собираем студента из сессии.
 */
export const getOwnStudent = cache(
  async (uid: string, email = "", name = ""): Promise<Student> => {
    let own = await getStudent(uid);

    if (!own && email) {
      try {
        const snap = await adminDb()
          .collection("users")
          .where("email", "==", email.toLowerCase())
          .limit(1)
          .get();
        const doc = snap.docs[0];
        if (doc) own = toStudent(doc.id, doc.data());
      } catch (e) {
        console.error("[getOwnStudent] email lookup failed:", e);
      }
    }

    if (!own) {
      return {
        id: uid,
        name,
        email,
        group: "",
        lastLoginAt: null,
        ticketNumber: null,
        ticketUrl: null,
        choice: null,
      };
    }

    return { ...own, name: own.name || name, email: own.email || email };
  },
);
