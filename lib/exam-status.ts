import "server-only";
import { adminDb } from "@/lib/firebase/admin-db";

export async function getExamStatus() {
    const doc = await adminDb().collection("examSession").doc("status").get();
    const data = doc.data();
    return {
        active: data?.active === true,
        name: typeof data?.name === "string" ? data.name : "",
    };
}

export async function getExamActive(): Promise<boolean> {
    return (await getExamStatus()).active;
}
