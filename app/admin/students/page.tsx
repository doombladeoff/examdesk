import { adminDb } from "@/lib/firebase-admin";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Студенты · Консоль" };

type Student = {
  id: string;
  name: string;
  email: string;
  lastLoginAt: Date | null;
};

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
    .select("name", "email", "lastLoginAt")
    .get();

  return snap.docs
    .map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        name: typeof data.name === "string" ? data.name : "",
        email: typeof data.email === "string" ? data.email : "",
        lastLoginAt: toDate(data.lastLoginAt),
      };
    })
    .sort(
      (a, b) =>
        (b.lastLoginAt?.getTime() ?? 0) - (a.lastLoginAt?.getTime() ?? 0),
    );
}

const formatter = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export default async function StudentsPage() {
  await requireAdmin();
  const students = await getStudents();

  return (
    <>
      <h1>Студенты</h1>
      <p className="lead">
        Всего: {students.length}. Сначала те, кто входил недавно. Время в UTC.
      </p>

      {students.length === 0 ? (
        <p className="lead">В коллекции users пока нет документов.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Имя</th>
                <th scope="col">Email</th>
                <th scope="col">Последний вход</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>{s.name || <span className="muted">Без имени</span>}</td>
                  <td>{s.email || <span className="muted">—</span>}</td>
                  <td>
                    {s.lastLoginAt ? (
                      <time dateTime={s.lastLoginAt.toISOString()}>
                        {formatter.format(s.lastLoginAt)}
                      </time>
                    ) : (
                      <span className="muted">Не входил</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
