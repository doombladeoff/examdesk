import { getSession } from "@/lib/auth/session";
import { DashboardNav } from ".";
import { signOutAction } from "@/lib/actions/auth";

export async function DashboardNavServer() {
    const session = await getSession();
    if (!session?.isAdmin) return null;

    return <DashboardNav isAdmin={session.isAdmin} signOutAction={signOutAction} account={{ name: session.name, email: session.email, photo: session.picture }} />;
}
