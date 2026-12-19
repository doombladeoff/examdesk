import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { SESSION_COOKIE } from "@/lib/constants";

async function readSession(checkRevoked: boolean) {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!cookie) return null;

  try {
    const token = await adminAuth().verifySessionCookie(cookie, checkRevoked);
    return {
      uid: token.uid,
      email: token.email,
      name: token.name as string | undefined,
      picture: token.picture,
      isAdmin: token.admin === true,
    };
  } catch {
    return null;
  }
}

export const getSession = cache(() => readSession(false)); // меню, главная
export const getVerifiedSession = cache(() => readSession(true)); // админка

export function safeNextPath(next: string | undefined, fallback = "/") {
  return next && /^\/(?![/\\])[\w\-/?=&%.]*$/.test(next) ? next : fallback;
}
