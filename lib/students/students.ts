import "server-only";
import { cache } from "react";
import type { DocumentData } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import { TEACHER_ROLE } from "@/lib/teachers/role";
import { toDate } from "@/utils/date/date";
import type { Student, StudentListItem } from "@/types/student";

/** Для списка хватает этих полей: меньше данных из Firestore и в RSC-payload. */
const LIST_FIELDS = [
    "name",
    "email",
    "group",
    "lastLoginAt",
    "ticketNumber",
    "ticketUrl",
    "role",
] as const;

const FIELDS = [
    ...LIST_FIELDS,
    "createdAt",
    "photoURL",
    "ticketNumber",
    "choice",
    "examName",
    "ticketUrl",
] as const;

function toStudent(id: string, data: DocumentData): Student {
    return {
        id,
        name: typeof data.name === "string" ? data.name : "",
        email: typeof data.email === "string" ? data.email : "",
        group: typeof data.group === "string" ? data.group : "",
        lastLoginAt: toDate(data.lastLoginAt)?.toISOString() ?? null,
        createdAt: toDate(data.createdAt)?.toISOString() ?? null,
        photo:
            typeof data.photoURL === "string" && data.photoURL ? data.photoURL : null,
        ticketNumber:
            typeof data.ticketNumber === "number" ? data.ticketNumber : null,
        ticketUrl: typeof data.ticketUrl === "string" ? data.ticketUrl : null,
        choice: typeof data.choice === "string" ? data.choice : null,
        examName: typeof data.examName === "string" ? data.examName : null,
        isTeacher: data.role === TEACHER_ROLE,
    };
}

const lastLogin = (s: StudentListItem) =>
    s.lastLoginAt ? Date.parse(s.lastLoginAt) : 0;

/** Студенты для списка без преподавателей, свежие входы сверху. Один запрос на рендер. */
export const getStudentList = cache(async (): Promise<StudentListItem[]> => {
    const snap = await adminDb()
        .collection("users")
        .select(...LIST_FIELDS)
        .get();

    return snap.docs
        .filter(doc => doc.data().role !== TEACHER_ROLE)
        .map((doc) => {
            const s = toStudent(doc.id, doc.data());
            return {
                id: s.id,
                name: s.name,
                email: s.email,
                group: s.group,
                lastLoginAt: s.lastLoginAt,
                ticketNumber: s.ticketNumber ?? null,
                hasTicketUrl: !!s.ticketUrl,
            };
        })
        .sort((a, b) => lastLogin(b) - lastLogin(a));
});

/** Один студент по id документа. null, если не найден или id некорректен. */
export const getStudent = cache(async (id: string): Promise<Student | null> => {
    try {
        const db = adminDb();
        // fieldMask: из документа читаются только нужные поля
        const [doc] = await db.getAll(db.collection("users").doc(id), {
            fieldMask: [...FIELDS],
        });
        return doc.exists ? toStudent(doc.id, doc.data() ?? {}) : null;
    }
    catch {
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
            }
            catch (e) {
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
                createdAt: null,
                photo: null,
                ticketNumber: null,
                ticketUrl: null,
                choice: null,
            };
        }

        return { ...own, name: own.name || name, email: own.email || email };
    },
);
