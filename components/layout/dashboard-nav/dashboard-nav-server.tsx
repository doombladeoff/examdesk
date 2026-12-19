import { getSession } from "@/lib/session";
import { DashboardNav } from ".";

export async function DashboardNavServer() {
  const session = await getSession();
  if (!session) return null;

  return <DashboardNav isAdmin={session.isAdmin} />;
}
