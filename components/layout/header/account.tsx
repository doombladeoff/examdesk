import { signOutAction } from "@/lib/actions/auth";
import { getSession } from "@/lib/session";
import { AccountClient } from "./account-client";

export async function Account() {
    const session = await getSession();
    if (!session || session.isAdmin) return null;

    return <AccountClient signOutAction={signOutAction} />;
}
