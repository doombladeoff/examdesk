import { Monitor, Smartphone } from "lucide-react";
import profile from "@/components/profile/profile.module.css";
import { LocalTime } from "@/components/ui/data/local-time";
import { Section } from "@/components/ui/layout/section";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import type { Login } from "@/types/login";
import { formatPlace } from "@/utils/logins/login-source";
import { EndSessions } from "./end-sessions";
import styles from "./login-history.module.css";

const MOBILE = ["iPhone", "iPad", "Android"];

/** Последние входы человека: с какого устройства, откуда и когда. */
export async function LoginHistory({ uid, logins }: { uid: string; logins: Login[] }) {
    const { t, locale } = await getTranslator();

    return (
        <Section id="logins" title={t("profile.logins.title")} action={<EndSessions uid={uid} />}>
            <div className={profile.card}>
                {logins.length
                    ? (
                            <ul className={styles.list}>
                                {logins.map(({ at, browser, system, ip, city, country }) => {
                                    const Icon = MOBILE.includes(system) ? Smartphone : Monitor;
                                    return (
                                        <li key={at} className={styles.login}>
                                            <Icon size={18} aria-hidden />
                                            <span className={styles.text}>
                                                <span className={styles.device}>{[system, browser].filter(Boolean).join(" · ") || t("profile.logins.unknownDevice")}</span>
                                                <span className={styles.place}>{[formatPlace({ city, country }, locale) || t("profile.logins.unknownPlace"), ip].filter(Boolean).join(" · ")}</span>
                                            </span>
                                            <LocalTime iso={at} className={styles.time} />
                                        </li>
                                    );
                                })}
                            </ul>
                        )
                    : <Typography type="body" color="muted" className={styles.empty}>{t("profile.logins.empty")}</Typography>}
            </div>
            {logins.length > 0 && <Typography type="body-sm" color="muted" className={styles.hint}>{t("profile.logins.hint")}</Typography>}
        </Section>
    );
}
