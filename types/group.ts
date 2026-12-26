export type GroupStudent = { name: string; email: string };

/** Группа, загруженная из списка участников курса. */
export type StudentGroup = { id: string; name: string; students: GroupStudent[] };
