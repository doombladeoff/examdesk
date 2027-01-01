"use server";

import { FieldValue } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { TRUSTED_EMAILS } from "@/lib/access/trusted-emails";
import { errorCode, runPool } from "@/lib/async/pool";
import { assertAdmin } from "@/lib/auth/guards";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { adminDb } from "@/lib/firebase/admin-db";
import { domainOf, isDomain, isPublicDomain, readAddress } from "@/utils/access/trusted-address";
import { isUniversityEmail } from "@/utils/auth/allowed-email";
import { normalizeEmail } from "@/utils/validation/exam-validation";

export type AddTrustedEmailError = "invalid" | "university" | "public" | "exists" | "covered";

/** Разрешает вход с этой почтой или с любой почтой домена. Аккаунта может ещё не быть. null: всё получилось. */
export async function addTrustedEmail(value: string): Promise<AddTrustedEmailError | null> {
    const admin = await assertAdmin();
    const address = readAddress(value);
    if (!address) return "invalid";
    if (isUniversityEmail(address)) return "university";
    if (isDomain(address) && isPublicDomain(address)) return "public";
    const trusted = adminDb().collection(TRUSTED_EMAILS);
    if (!isDomain(address) && (await trusted.doc(domainOf(address)).get()).exists) return "covered";
    try {
        await trusted.doc(address).create({
            addedAt: FieldValue.serverTimestamp(),
            addedBy: { uid: admin.uid, name: admin.name ?? "", email: admin.email ?? "" },
        });
    }
    catch (error) {
        if ((error as { code?: unknown }).code !== 6) throw error; // 6: документ уже есть
        return "exists";
    }
    revalidatePath("/admin/access");
    return null;
}

/** Забирает разрешение и закрывает сессии тех, кому больше нельзя войти. */
export async function removeTrustedEmail(value: string) {
    await assertAdmin();
    const address = readAddress(value);
    if (!address) throw new Error("Invalid request");

    // Сначала чтение: если оно не удастся, запись останется в списке и удаление можно повторить
    const closing = isDomain(address) ? await findDomainUsers(address) : await releaseUser(address);
    await adminDb().collection(TRUSTED_EMAILS).doc(address).delete();
    // После удаления из списка: иначе человек успел бы войти снова
    await runPool(closing, 10, uid => adminAuth().revokeRefreshTokens(uid));
    revalidatePath("/admin/access");
}

/** Чью сессию закрыть вместе с почтой. Преподавателю и человеку из разрешённого домена можно входить и без неё. */
async function releaseUser(email: string): Promise<string[]> {
    const auth = adminAuth();
    try {
        const user = await auth.getUserByEmail(email);
        // Раньше разрешение хранилось отметкой в самом аккаунте: оставшись там, она пустила бы снова
        if (user.customClaims?.trusted !== undefined) {
            const claims = { ...user.customClaims };
            delete claims.trusted;
            await auth.setCustomUserClaims(user.uid, claims);
        }
        if (user.customClaims?.admin === true) return [];
        return (await adminDb().collection(TRUSTED_EMAILS).doc(domainOf(email)).get()).exists ? [] : [user.uid];
    }
    catch (error) {
        if (errorCode(error) !== "auth/user-not-found") throw error;
        return [];
    }
}

/** Кто входил только благодаря домену: без прав преподавателя и без своего разрешения. */
async function findDomainUsers(domain: string): Promise<string[]> {
    const { docs } = await adminDb().collection(TRUSTED_EMAILS).get();
    const allowed = new Set(docs.map(doc => doc.id));
    const found: string[] = [];
    let pageToken: string | undefined;
    do {
        const page = await adminAuth().listUsers(1000, pageToken);
        for (const { uid, email: address, customClaims } of page.users) {
            const email = normalizeEmail(address);
            if (!email || domainOf(email) !== domain || allowed.has(email)) continue;
            if (customClaims?.admin !== true && customClaims?.trusted !== true) found.push(uid);
        }
        pageToken = page.pageToken;
    } while (pageToken);
    return found;
}
