"use server";

import { cookies } from "next/headers";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, isLocale } from "./config";

/**
 * Запоминает язык в cookie. После экшена, который меняет cookie, Next сам
 * перерисовывает текущую страницу: состояние форм на клиенте сохраняется.
 */
export async function setLocale(locale: string): Promise<void> {
    if (!isLocale(locale)) return;

    (await cookies()).set(LOCALE_COOKIE, locale, {
        path: "/",
        maxAge: LOCALE_COOKIE_MAX_AGE,
        sameSite: "lax",
    });
}
