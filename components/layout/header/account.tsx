import { signOutAction } from "@/lib/actions/auth";
import { getSession } from "@/lib/auth/session";
import { AccountClient } from "./account-client";
import styles from "./header.module.css";

export async function Account() {
    const session = await getSession();
    if (!session) return null;

    const account = <AccountClient signOutAction={signOutAction} />;
    return session.isAdmin ? <div className={styles.phoneOnly}>{account}</div> : account;
}
