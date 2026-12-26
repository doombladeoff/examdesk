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

export type Account = { isAdmin: boolean; photo: string | null; createdAt: string | null; lastLoginAt: string | null };

const toIso = (value: string | null | undefined) => {
    const time = Date.parse(value ?? "");
    return Number.isNaN(time) ? null : new Date(time).toISOString();
};

/** Аккаунты по uid вместе с правами. Кого в Firebase Auth нет, того нет и в ответе. */
export async function getAccounts(uids: readonly string[]): Promise<Map<string, Account>> {
    const accounts = new Map<string, Account>();
    // getUsers принимает не больше 100 человек за раз
    for (let i = 0; i < uids.length; i += 100) {
        const { users } = await adminAuth().getUsers(uids.slice(i, i + 100).map(uid => ({ uid })));
        for (const user of users) {
            accounts.set(user.uid, {
                isAdmin: user.customClaims?.admin === true,
                photo: user.photoURL ?? null,
                createdAt: toIso(user.metadata.creationTime),
                lastLoginAt: toIso(user.metadata.lastSignInTime),
            });
        }
    }
    return accounts;
}
