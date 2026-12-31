import { useI18n } from "@/i18n/client";
import styles from "./excel-editor.module.css";

export function EditorLoading() {
    const { t } = useI18n();
    return <div className={styles.state} role="status">{t("home.table.editor.loading")}</div>;
}
