import { adminDb } from "@/lib/firebase/firebase-admin";
import { makeFakeStudents } from "./fake-students";
import { StudentsView } from "./students-view";
import type { Student } from "./types";

function toDate(value: unknown): Date | null {
  if (!value) return null;
  // Firestore Timestamp
  if (typeof (value as { toDate?: unknown }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate();
  }
  // На случай, если поле сохранено строкой или числом
  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

async function getStudents(): Promise<Student[]> {
  const snap = await adminDb()
    .collection("users")
    .select(
      "name",
      "email",
      "group",
      "lastLoginAt",
      "ticketNumber",
      "choice",
      "ticketUrl",
    )
    .get();

  return snap.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      name: typeof data.name === "string" ? data.name : "",
      email: typeof data.email === "string" ? data.email : "",
      group: typeof data.group === "string" ? data.group : "",
      lastLoginAt: toDate(data.lastLoginAt)?.toISOString() ?? null,
      ticketNumber:
        typeof data.ticketNumber === "number" ? data.ticketNumber : null,
      ticketUrl: typeof data.ticketUrl === "string" ? data.ticketUrl : null,
      choice: typeof data.choice === "string" ? data.choice : null,
    };
  });
}

export async function StudentsTable() {
  const real = await getStudents();

  // Фейковые данные только в dev, в production их быть не может
  const fake =
    process.env.NODE_ENV === "development" ? makeFakeStudents(50) : [];

  const students = [...real, ...fake].sort(
    (a, b) =>
      (b.lastLoginAt ? Date.parse(b.lastLoginAt) : 0) -
      (a.lastLoginAt ? Date.parse(a.lastLoginAt) : 0),
  );

  return <StudentsView students={students} />;
}
