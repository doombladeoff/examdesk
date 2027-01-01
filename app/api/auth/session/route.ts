import { randomUUID } from "node:crypto";
import { after, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { isTrustedEmail } from "@/lib/access/trusted-emails";
import { DEVICE_COOKIE, DEVICE_MAX_AGE_SECONDS, readDeviceMark } from "@/lib/devices/current-device";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { adminDb } from "@/lib/firebase/admin-db";
import { recordLogin } from "@/lib/logins/logins";
import { TEACHER_ROLE } from "@/lib/teachers/role";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/auth/constants";
import { canSignIn } from "@/utils/auth/allowed-email";
import { readLoginSource } from "@/utils/logins/login-source";

export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const idToken = body?.idToken;

    if (typeof idToken !== "string") {
        return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }

    const auth = adminAuth();

    try {
        const decoded = await auth.verifyIdToken(idToken, true);

        if (Date.now() / 1000 - decoded.auth_time > 5 * 60) {
            return NextResponse.json(
                { error: "recent_login_required" },
                { status: 401 },
            );
        }

        // До любых записей: чужой аккаунт не попадает ни в users, ни в журнал входов
        // Список разрешённых читается, только если без него войти нельзя
        if (!canSignIn(decoded) && !canSignIn({ ...decoded, trusted: await isTrustedEmail(decoded.email) })) {
            return NextResponse.json({ error: "email_not_allowed" }, { status: 403 });
        }

        // Создаём или обновляем /users/{uid}. Выполняется после ответа:
        // вход не ждёт запись. Фото и дата первого входа сохраняются здесь,
        // чтобы страницы не обращались за ними в Firebase Auth.
        after(async () => {
            try {
                const ref = adminDb().collection("users").doc(decoded.uid);
                const snap = await ref.get();

                await ref.set(
                    {
                        email: decoded.email ?? "",
                        name: decoded.name ?? "",
                        photoURL: decoded.picture ?? "",
                        lastLoginAt: FieldValue.serverTimestamp(),
                        // Кому выдали права, тот преподаватель. Без прав отметка не снимается: её могли поставить раньше прав
                        ...(decoded.admin === true ? { role: TEACHER_ROLE } : {}),
                        ...(snap.data()?.createdAt
                            ? {}
                            : { createdAt: FieldValue.serverTimestamp() }),
                    },
                    { merge: true },
                );
            }
            catch (error) {
                console.error("User save error:", error);
            }
        });

        const sessionCookie = await auth.createSessionCookie(idToken, {
            expiresIn: SESSION_MAX_AGE_SECONDS * 1000,
        });

        // Сессия создана: вход состоялся. Запись тоже не задерживает ответ
        const source = readLoginSource(request.headers);
        after(() => recordLogin(decoded.uid, source));

        const response = NextResponse.json({ ok: true });
        response.cookies.set(SESSION_COOKIE, sessionCookie, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: SESSION_MAX_AGE_SECONDS,
        });
        // По метке видно, что билет открыли в другом браузере. Она остаётся той же при каждом новом входе
        response.cookies.set(DEVICE_COOKIE, await readDeviceMark() || randomUUID(), {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: DEVICE_MAX_AGE_SECONDS,
        });
        return response;
    }
    catch (error) {
        console.error("Session error:", error);
        return NextResponse.json({ error: "invalid_token" }, { status: 401 });
    }
}
