import type { ReactNode } from "react";
import { Mail } from "lucide-react";
import { CopyButton } from "@/components/ui/actions/copy-button";
import { Avatar } from "@/components/ui/data/avatar";
import { BackLink } from "@/components/ui/layout/back-link";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import styles from "./profile.module.css";

type Props = {
    back: { href: string; label: string };
    person: { name: string; email: string; photo?: string | null };
    /** Плашки под почтой: группа, состояние. */
    children?: ReactNode;
    /** Действие рядом с письмом. */
    action?: ReactNode;
};

/** Шапка страницы человека: фото, имя, почта и письмо. */
export async function ProfileHero({ back, person: { name, email, photo }, children, action }: Props) {
    const { t } = await getTranslator();

    return (
        <>
            <BackLink href={back.href}>{back.label}</BackLink>

            <section className={styles.hero}>
                <Avatar size="xl" name={name} email={email} photo={photo} eager />

                <div className={styles.heroBody}>
                    <Typography type="h1" className={styles.name}>{name || t("profile.noName")}</Typography>

                    {email && (
                        <div className={styles.email}>
                            <span>{email}</span>
                            <CopyButton value={email} label={t("profile.copyEmail")} />
                        </div>
                    )}

                    {children && <div className={styles.chips}>{children}</div>}
                </div>

                {action}
                {email && (
                    <a className="btn btn-secondary" href={`mailto:${email}`}>
                        <Mail size={16} aria-hidden />
                        {t("profile.write")}
                    </a>
                )}
            </section>
        </>
    );
}
