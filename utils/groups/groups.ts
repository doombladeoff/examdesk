import type { Answer } from "@/types/answer";
import type { GroupStudent, StudentGroup } from "@/types/group";
import { MAX_GROUP_STUDENTS, MAX_STUDENT_GROUP, findStudentRowError, normalizeEmail } from "@/utils/validation/exam-validation";

export type GroupDraft = Omit<StudentGroup, "id" | "version">;

/** По почте, а без неё по имени: так один человек не попадёт в группу дважды. */
const memberKey = ({ name, email }: GroupStudent) => email || `name:${name}`;

/**
 * Раскладывает участников по группам. Moodle пишет несколько групп через запятую: такой студент
 * попадёт в каждую. Кто без группы, те собраны под пустым названием, его спросит форма.
 */
export function splitByGroup(rows: readonly Answer[]): GroupDraft[] {
    const groups = new Map<string, Map<string, GroupStudent>>();
    for (const { name, email, group } of rows) {
        const names = group.split(",").map(item => item.trim()).filter(Boolean);
        for (const key of names.length ? names : [""]) {
            const members = groups.get(key) ?? new Map<string, GroupStudent>();
            const student = { name, email: normalizeEmail(email) };
            members.set(memberKey(student), student);
            groups.set(key, members);
        }
    }
    return [...groups].map(([name, members]) => ({ name, students: [...members.values()] }));
}

/**
 * Одна группа из нескольких: студенты по алфавиту, у каждого указана исходная группа.
 * Названия идут через запятую, слишком длинное введут вручную.
 */
export function mergeGroups(groups: readonly GroupDraft[]): GroupDraft {
    const name = groups.map(group => group.name.trim()).filter(Boolean).join(", ");
    const members = new Map<string, GroupStudent>();
    for (const { name, students } of groups) {
        for (const student of students) {
            const key = memberKey(student);
            // Кто состоит в нескольких группах, у того указаны все
            const own = [members.get(key)?.group, name.trim()].filter(Boolean).join(", ").slice(0, MAX_STUDENT_GROUP);
            members.set(key, own ? { ...student, group: own } : student);
        }
    }
    return {
        name: name.length <= MAX_STUDENT_GROUP ? name : "",
        students: [...members.values()].sort((a, b) => a.name.localeCompare(b.name, "uk")),
    };
}

/** Строки экзамена из группы. Билеты раздаются уже в форме. */
export function groupToAnswers({ name, students }: GroupDraft): Answer[] {
    return students.map(student => ({ ...student, group: student.group || name, choice: "", ticketNumber: null }));
}

export function isValidGroupName(name: unknown) {
    return typeof name === "string" && name.trim().length > 0 && name.trim().length <= MAX_STUDENT_GROUP;
}

const isGroupLabel = (group: unknown) => group === undefined || (typeof group === "string" && group.length <= MAX_STUDENT_GROUP);

/** Одни правила для окна импорта и серверного экшена. Название проверяется отдельно. */
export function areValidGroupStudents(students: unknown): students is GroupStudent[] {
    return Array.isArray(students)
        && students.length > 0
        && students.length <= MAX_GROUP_STUDENTS
        && students.every(item => typeof item?.name === "string" && typeof item?.email === "string" && isGroupLabel(item.group) && (item.name.trim() || item.email.trim()))
        && !findStudentRowError(groupToAnswers({ name: "", students }));
}

/** Своя группа из профиля важнее, иначе берётся загруженная группа с этой почтой. */
export function resolveGroup(student: { group: string; email: string }, groups: readonly StudentGroup[]) {
    const email = normalizeEmail(student.email);
    if (student.group || !email) return student.group;
    for (const { name, students } of groups) {
        const found = students.find(item => item.email === email);
        if (found) return found.group || name;
    }
    return "";
}
