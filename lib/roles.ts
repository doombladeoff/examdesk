import { adminDb } from "@/lib/firebase/admin-db";

export async function isAdmin(uid: string): Promise<boolean> {
    try {
        const snap = await adminDb().collection("admins").doc(uid).get();
        console.log("[isAdmin]", { uid, exists: snap.exists, data: snap.data() });
        return snap.exists && snap.data()?.isAdmin === true;
    }
    catch (e) {
        console.error("[isAdmin] failed:", e);
        return false;
    }
}
