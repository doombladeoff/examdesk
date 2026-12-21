import { getSession } from "@/lib/session";
import { DashboardNav } from ".";

export async function DashboardNavServer() {
  const session = await getSession();
  if (!session?.isAdmin) return null;

  return <DashboardNav isAdmin={session.isAdmin} account={{ name: session.name, email: session.email, photo: session.picture }} />;
}
