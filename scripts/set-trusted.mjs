import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

initializeApp({
    credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
});

// Разрешает вход с почтой не на @nure.ua. Прав преподавателя не даёт, для них есть set-admin.mjs
const [email, mode] = process.argv.slice(2);
if (!email) throw new Error("Укажите email");

const auth = getAuth();
const user = await auth.getUserByEmail(email).catch((error) => {
    if (error.code !== "auth/user-not-found") throw error;
    throw new Error("Аккаунта ещё нет. Попробуйте войти на сайт с этой почтой: вход не пройдёт, но аккаунт появится");
});
const trusted = mode !== "remove";

await auth.setCustomUserClaims(user.uid, { ...user.customClaims, trusted });
if (!trusted) await auth.revokeRefreshTokens(user.uid); // старые сессии отзываются

console.log(`${email}: trusted = ${trusted}. Нужно войти заново.`);
