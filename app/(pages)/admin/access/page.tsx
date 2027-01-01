import type { Metadata } from "next";
import { TrustedEmails } from "@/components/access/trusted-emails";
import { PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { listTrustedEmails } from "@/lib/access/trusted-emails";
import { requireAdmin } from "@/lib/auth/guards";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("access.title") };
}

/** Кому можно войти с почтой не на @nure.ua. */
export default async function AccessPage() {
    // Проверка прав и чтение идут параллельно: без прав до вывода дело не дойдёт
    const [, emails] = await Promise.all([requireAdmin(), listTrustedEmails()]);

    return (
        <Messages ns={["access"]}>
            <PageStack>
                <TrustedEmails emails={emails} />
            </PageStack>
        </Messages>
    );
}
