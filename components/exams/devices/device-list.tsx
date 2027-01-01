"use client";

import { MonitorSmartphone } from "lucide-react";
import { LocalTime } from "@/components/ui/data/local-time";
import { HoverCard } from "@/components/ui/overlay/hover-card";
import { useI18n } from "@/i18n/client";
import type { ExamDevice } from "@/types/exam-activity";
import styles from "./device-list.module.css";

/** Отметка «билет открывали с разных устройств». Сами устройства видны в карточке. */
export function DeviceList({ devices }: { devices: ExamDevice[] }) {
    const { t, plural } = useI18n();

    return (
        <HoverCard
            className={styles.trigger}
            title={t("home.live.devices.title")}
            trigger={(
                <>
                    <MonitorSmartphone size={16} aria-hidden />
                    {plural("home.live.devices.plural", devices.length)}
                </>
            )}
        >
            <ul className={styles.list}>
                {devices.map(({ browser, system, ip, at }, index) => (
                    <li key={index}>
                        <span className={styles.device}>{[system, browser].filter(Boolean).join(" · ") || t("home.live.devices.unknown")}</span>
                        {at && <LocalTime iso={at} timeOnly className={styles.time} />}
                        {ip && <span className={styles.ip}>{ip}</span>}
                    </li>
                ))}
            </ul>
            <p className={styles.hint}>{t("home.live.devices.hint")}</p>
        </HoverCard>
    );
}
