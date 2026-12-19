import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getStudentList } from "@/lib/students";
import { StudentsList } from "./students-list";

/**
 * Серверная часть списка. Проверка прав и чтение коллекции идут параллельно:
 * страница ждёт самый медленный из двух запросов, а не сумму.
 */
export async function StudentsTable() {
  // Данные читаются только при запросе, а не при сборке
  await connection();

  const [, students] = await Promise.all([requireAdmin(), getStudentList()]);

  return <StudentsList students={students} />;
}
