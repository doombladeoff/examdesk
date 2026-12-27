export type GroupStudent = {
    name: string;
    email: string;
    /** Исходная группа, если список собран из нескольких. */
    group?: string;
};

/** Группа, загруженная из списка участников курса. */
export type StudentGroup = {
    id: string;
    name: string;
    students: GroupStudent[];
    /** Меняется при каждом сохранении: по ней видно, что группу успел изменить кто-то другой. */
    version: string;
};
