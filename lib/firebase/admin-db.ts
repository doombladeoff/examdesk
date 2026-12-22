import { getFirestore } from "firebase-admin/firestore";
import { adminApp } from "./admin-app";

export function adminDb() {
    return getFirestore(adminApp());
}
