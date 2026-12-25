import "server-only";
import { cache } from "react";
import { adminAuth } from "@/lib/firebase/admin-auth";

type AuthInfo = {
    photo: string | null;
    /** Дата создания аккаунта в Firebase Auth, ISO. */
    createdAt: string | null;
};

/**
 * Данные из Firebase Auth по uid или email. Это отдельный сетевой запрос,
 * поэтому вызываем его только если в документе пользователя нет фото
 * или даты (они сохраняются при входе, см. api/auth/session).
 */
export const getUserAuthInfo = cache(
    async (key: string): Promise<AuthInfo | null> => {
        try {
            const auth = adminAuth();
            const user = key.includes("@")
                ? await auth.getUserByEmail(key.trim().toLowerCase())
                : await auth.getUser(key);

            const created = Date.parse(user.metadata.creationTime);

            return {
                photo:
                    user.providerData.find(p => p.providerId === "google.com")
                        ?.photoURL
                        ?? user.photoURL
                        ?? null,
                createdAt: Number.isNaN(created) ? null : new Date(created).toISOString(),
            };
        }
        catch {
            return null; // пользователя нет в Auth
        }
    },
);
