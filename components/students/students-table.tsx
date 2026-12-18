import { requireAdmin } from "@/lib/auth";
import { getStudents } from "@/lib/students";
import { StudentsList } from "./students-list";

/** Серверная часть: читает данные и отдаёт клиентскому списку только нужные поля. */
export async function StudentsTable() {
  await requireAdmin();
  const students = await getStudents();

  return (
    <StudentsList
      students={students.map(({ id, name, email, group, lastLoginAt }) => ({
        id,
        name,
        email,
        group,
        lastLoginAt,
      }))}
    />
  );
}
