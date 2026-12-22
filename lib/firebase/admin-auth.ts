import { getAuth } from "firebase-admin/auth";
import { adminApp } from "./admin-app";

/**
 * Только Auth. proxy.ts и проверка сессии импортируют именно этот файл:
 * @google-cloud/firestore (gRPC, protobuf) с ним не загружается.
 */
export function adminAuth() {
    return getAuth(adminApp());
}
