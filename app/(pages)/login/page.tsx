import { Typography } from "@/components/ui/typography";
import { redirect } from "next/navigation";
import { getSession, safeNextPath } from "@/lib/session";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import MotionProvider from "@/components/layout/providers/motion-provider";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import styles from "./login.module.css";

type Props = {
    searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
    const { next } = await searchParams;
    const target = safeNextPath(next, "/");
    const session = await getSession();
    if (session) redirect(target);

    const { t } = await getTranslator();

    return (
        <div className={styles.login}>
            <section className={styles.panel} aria-labelledby="login-title">
                <div className={styles.heading}>
                    <Typography type="h1" id="login-title">{t("auth.title")}</Typography>
                    <Typography type="body">{t("auth.lead")}</Typography>
                </div>
                <div className={styles.action}>
                    <Messages ns={["auth"]}>
                        <MotionProvider><GoogleAuthButton next={target} /></MotionProvider>
                    </Messages>
                </div>
            </section>
        </div>
    );
}
