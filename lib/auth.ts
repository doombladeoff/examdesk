import "server-only";
import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/session";

export async function requireAdmin() {
  const session = await getVerifiedSession();
  if (!session) redirect("/login?next=/admin");
  if (!session.isAdmin) redirect("/?error=forbidden");
  return session;
}
