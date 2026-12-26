import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { listGroups } from "@/lib/groups/groups";
import { getStudentList } from "@/lib/students/students";
import { Messages } from "@/i18n/messages-provider";
import { resolveGroup } from "@/utils/groups/groups";
import { GroupsList } from "@/components/students/groups/groups-list";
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

    const [, students, groups] = await Promise.all([requireAdmin(), getStudentList(), listGroups()]);

    return (
        <Messages ns={["students"]}>
            <GroupsList groups={groups} />
            <StudentsList students={students.map(student => ({ ...student, group: resolveGroup(student, groups) }))} />
        </Messages>
    );
}
