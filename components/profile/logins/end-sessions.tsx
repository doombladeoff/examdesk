"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { ConfirmAction } from "@/components/ui/overlay/confirm-action";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { endSessions } from "@/lib/actions/sessions";

/** Выход человека с сайта на всех устройствах. */
export function EndSessions({ uid }: { uid: string }) {
    const { t } = useI18n();
    const [ended, setEnded] = useState(false);

    return (
        <div role="status">
            {ended
                ? <Typography type="body" color="muted">{t("profile.logins.ended")}</Typography>
                : (
                        <ConfirmAction
                            icon={LogOut}
                            warning
                            showLabel
                            label={t("profile.logins.end")}
                            title={t("profile.logins.endTitle")}
                            description={t("profile.logins.endText")}
                            error={t("profile.logins.endError")}
                            action={async () => {
                                await endSessions(uid);
                                setEnded(true);
                            }}
                        />
                    )}
        </div>
    );
}
