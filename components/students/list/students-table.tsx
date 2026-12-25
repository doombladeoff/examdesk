import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { getStudentList } from "@/lib/students/students";
import { Messages } from "@/i18n/messages-provider";
import { StudentsList } from "./students-list";

/**
 * Серверная часть списка. Проверка прав и чтение коллекции идут параллельно:
 * страница ждёт самый медленный из двух запросов, а не сумму.
 */
export async function StudentsTable() {
    // Данные читаются только при запросе, а не при сборке. Без этого getStudentList
    // стартует уже во время пререндера (Promise.all запускает оба вызова сразу,
    // а cookies() внутри requireAdmin объявляет страницу динамической позже),
    // и каждый деплой читает всю коллекцию users.
    await connection();

    const [, students] = await Promise.all([requireAdmin(), getStudentList()]);

    return (
        <Messages ns={["students"]}>
            <StudentsList students={students} />
        </Messages>
    );
}
