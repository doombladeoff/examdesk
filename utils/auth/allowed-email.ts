/** Почта университета: с ней войти может каждый. */
export const EMAIL_DOMAIN = "nure.ua";

type Claims = { email?: string; email_verified?: boolean; admin?: unknown; trusted?: unknown };

/** Почта ровно на @nure.ua, без поддоменов. */
export function isUniversityEmail(email: string) {
    return email.toLowerCase().endsWith(`@${EMAIL_DOMAIN}`);
}

/**
 * Можно ли войти: подтверждённая почта ровно на @nure.ua, права администратора или разрешение.
 * Права выдаёт только скрипт set-admin, разрешения лежат в списке на странице «Доступ».
 */
export function canSignIn({ email, email_verified: verified, admin, trusted }: Claims) {
    if (verified !== true || !email) return false;
    return admin === true || trusted === true || isUniversityEmail(email);
}
