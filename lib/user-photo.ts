import "server-only";
import { cache } from "react";
import { adminAuth } from "@/lib/firebase/firebase-admin";

type Photos = Map<string, string>;

/** Аватар одного пользователя по uid или по email. */
export const getUserPhoto = cache(
  async (key: string): Promise<string | null> => {
    try {
      const auth = adminAuth();
      const user = key.includes("@")
        ? await auth.getUserByEmail(key.trim().toLowerCase())
        : await auth.getUser(key);

      return (
        user.providerData.find((p) => p.providerId === "google.com")
          ?.photoURL ??
        user.photoURL ??
        null
      );
    } catch {
      return null; // пользователя нет в Auth
    }
  },
);

/** Аватары сразу нескольких пользователей по uid: Map<uid, url>. */
export async function getUserPhotos(uids: string[]): Promise<Photos> {
  const photos: Photos = new Map();

  for (let i = 0; i < uids.length; i += 100) {
    // getUsers принимает не больше 100 идентификаторов за раз
    const batch = uids.slice(i, i + 100).map((uid) => ({ uid }));
    const { users } = await adminAuth()
      .getUsers(batch)
      .catch(() => ({ users: [] }));

    for (const u of users) {
      const url =
        u.providerData.find((p) => p.providerId === "google.com")?.photoURL ??
        u.photoURL;
      if (url) photos.set(u.uid, url);
    }
  }

  return photos;
}
