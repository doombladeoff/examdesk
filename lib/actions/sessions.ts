"use server";

import { assertAdmin } from "@/lib/auth/guards";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { isDocId } from "@/utils/validation/exam-validation";

/** Закрывает все сессии человека. Войти снова он может сразу. */
export async function endSessions(uid: string) {
    await assertAdmin();
    if (!isDocId(uid)) throw new Error("Invalid request");
    await adminAuth().revokeRefreshTokens(uid);
}
