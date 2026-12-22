import "server-only";
import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/session";

export async function requireAdmin() {
    const session = await getVerifiedSession();
    if (!session) redirect("/login?next=/admin");
    if (!session.isAdmin) redirect("/?error=forbidden");
    return session;
}

// import { cache } from "react";
// import { redirect } from "next/navigation";
// import { getSession } from "@/lib/session";
// import { isAdmin } from "@/lib/roles";

// /** Один запрос к Firestore на рендер, даже если вызвано из layout, header и page. */
// export const getIsAdmin = cache(isAdmin);

// export const requireAdmin = cache(async () => {
//   const session = await getSession();
//   if (!session) redirect("/login?next=/");
//   if (!(await getIsAdmin(session.uid))) redirect("/?error=forbidden");
//   return session;
// });
