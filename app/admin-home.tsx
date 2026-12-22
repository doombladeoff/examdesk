import { Typography } from "@/components/ui/typography";
import { HomeActions } from "./home-actions";
import styles from "./home.module.css";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";

export async function AdminHome() {
    const { t } = await getTranslator();

    return (
        <Messages ns={["home"]}>
            <div className={styles.adminHome}>
                <Typography type="h1" className="sr-only">{t("home.adminHeading")}</Typography>
                <HomeActions />
            </div>
        </Messages>
    );
}
