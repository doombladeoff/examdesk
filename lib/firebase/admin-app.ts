import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";

/**
 * Общая инициализация Admin SDK. Здесь нет ни Auth, ни Firestore:
 * каждый потребитель импортирует только то, что ему нужно
 * (см. admin-auth.ts и admin-db.ts).
 */
export function adminApp() {
    if (getApps().length) return getApp();

    return initializeApp({
        credential: cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
        }),
    });
}
