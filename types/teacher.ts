export type Teacher = {
    id: string;
    name: string;
    email: string;
    photo: string | null;
    createdAt: string | null;
    lastLoginAt: string | null;
    /** Есть ли права администратора. Отметка «преподаватель» сама их не даёт. */
    hasAccess: boolean;
};
