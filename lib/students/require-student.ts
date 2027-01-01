import "server-only";
import { notFound, redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guards";
import { getStudent } from "@/lib/students/students";

/** Студент для страницы администратора. Преподавателя ведёт на его собственную страницу. */
export async function requireStudent(id: string) {
    // Проверка прав и чтение документа идут параллельно
    const [, student] = await Promise.all([requireAdmin(), getStudent(id)]);
    if (!student) notFound();
    if (student.isTeacher) redirect(`/admin/teachers/${encodeURIComponent(id)}`);
    return student;
}
