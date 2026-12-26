import { MobileMenu } from "@/components/layout/mobile-menu";
import { signOutAction } from "@/lib/actions/auth";
import { getSession } from "@/lib/auth/session";
import { AccountClient } from "./account-client";
import styles from "./header.module.css";

/** На телефоне меню; на компьютере выход: у администратора он уже есть в боковом меню. */
export async function Account() {
    const session = await getSession();
    if (!session) return <span data-guest hidden />;

    return (
        <>
            {!session.isAdmin && (
                <div className={styles.desktopOnly}>
                    <AccountClient signOutAction={signOutAction} />
                </div>
            )}
            <MobileMenu
                isAdmin={session.isAdmin}
                account={{ name: session.name, email: session.email, photo: session.picture }}
                signOutAction={signOutAction}
            />
        </>
    );
}
