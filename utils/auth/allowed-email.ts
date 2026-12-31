/** Почта университета: с ней войти может каждый. */
export const EMAIL_DOMAIN = "nure.ua";

type Claims = { email?: string; email_verified?: boolean; admin?: unknown; trusted?: unknown };

/**
 * Можно ли войти: подтверждённая почта ровно на @nure.ua или отметка в аккаунте.
 * Отметки admin и trusted ставят только скрипты set-admin и set-trusted.
 */
export function canSignIn({ email, email_verified: verified, admin, trusted }: Claims) {
    if (verified !== true || !email) return false;
    return admin === true || trusted === true || email.toLowerCase().endsWith(`@${EMAIL_DOMAIN}`);
}
