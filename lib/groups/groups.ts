import "server-only";
import { cache } from "react";
import type { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import type { GroupStudent, StudentGroup } from "@/types/group";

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
