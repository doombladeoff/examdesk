import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

initializeApp({
    credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
});

const [email, mode] = process.argv.slice(2);
if (!email) throw new Error("Укажите email");

const auth = getAuth();
const user = await auth.getUserByEmail(email);
const admin = mode !== "remove";

await auth.setCustomUserClaims(user.uid, { ...user.customClaims, admin });
// Отметка для списков: преподаватели отдельно от студентов
await getFirestore().collection("users").doc(user.uid).set({ role: admin ? "teacher" : FieldValue.delete() }, { merge: true });
await auth.revokeRefreshTokens(user.uid); // старые сессии отзываются

console.log(`${email}: admin = ${admin}. Нужно войти заново.`);
