import { redirect } from "next/navigation";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import MotionProvider from "@/components/layout/providers/motion-provider";
import { LogoMark } from "@/components/ui/brand/logo-mark";
import { Typography } from "@/components/ui/typography";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { getSession } from "@/lib/auth/session";
import { safeNextPath } from "@/utils/url/url";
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
                <LogoMark size="lg" />
                <div className={styles.heading}>
                    <Typography type="h1" id="login-title" className={styles.title}>{t("auth.introTitle")}</Typography>
                    <Typography type="body" color="muted" className={styles.lead}>{t("auth.introDescription")}</Typography>
                </div>
                <Messages ns={["auth"]}>
                    <MotionProvider><GoogleAuthButton next={target} /></MotionProvider>
                </Messages>
            </section>
        </div>
    );
}
