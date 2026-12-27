import "server-only";
import { cache } from "react";
import type { Timestamp } from "firebase-admin/firestore";
import { createTtlCache } from "@/lib/cache/ttl-cache";
import { adminDb } from "@/lib/firebase/admin-db";
import type { GroupStudent, StudentGroup } from "@/types/group";
import { resolveGroup } from "@/utils/groups/groups";
import { normalizeEmail } from "@/utils/validation/exam-validation";

export const STUDENT_GROUPS = "studentGroups";

const text = (value: unknown) => typeof value === "string" ? value : "";

/** Версия документа по времени его последней записи. */
export const groupVersion = (time?: Pick<Timestamp, "seconds" | "nanoseconds">) => time ? `${time.seconds}.${time.nanoseconds}` : "";

/** Загруженные группы по названию. */
export const listGroups = cache(async (): Promise<StudentGroup[]> => {
    const { docs } = await adminDb().collection(STUDENT_GROUPS).get();
    return docs
        .map((doc) => {
            const { name, students } = doc.data();
            return {
                id: doc.id,
                version: groupVersion(doc.updateTime),
                name: text(name),
                students: (Array.isArray(students) ? students : [])
                    .map((item): GroupStudent => ({
                        name: text(item?.name),
                        email: text(item?.email),
                        ...(text(item?.group) && { group: item.group }),
                    })),
            };
        })
        .sort((a, b) => a.name.localeCompare(b.name, "uk", { numeric: true }));
});

/** Главную открывает каждый студент, а списки групп меняются редко: читаем их не чаще раза в минуту. */
const shared = createTtlCache<StudentGroup[]>({ ttlMs: 60_000, maxEntries: 1 });

/** Группа и имя студента из загруженных списков по подтверждённой почте. Без них страница работает дальше, поэтому ошибка не важна. */
export async function findStudentInGroups(email: string): Promise<{ group: string; name: string }> {
    const unknown = { group: "", name: "" };
    if (!email) return unknown;
    try {
        const groups = await shared.get("all", listGroups) ?? [];
        const key = normalizeEmail(email);
        const member = groups.flatMap(group => group.students).find(student => student.email === key);
        return { group: resolveGroup({ group: "", email }, groups), name: member?.name ?? "" };
    }
    catch (error) {
        console.error("[findStudentInGroups]", error);
        return unknown;
    }
}

/** После правки групп на этом сервере студенты сразу видят новое. */
export function forgetGroups() {
    shared.delete("all");
}
