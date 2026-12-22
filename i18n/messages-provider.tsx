import type { ReactNode } from "react";
import { I18nProvider } from "./client";
import { getLocale, MESSAGES } from "./server";
import type { Namespace, PartialMessages } from "./types";

/**
 * Серверная обёртка: передаёт клиентским компонентам только перечисленные разделы словаря.
 *   <Messages ns={["students"]}><StudentsList /></Messages>
 */
export async function Messages({
    ns,
    children,
}: {
    ns: Namespace[];
    children: ReactNode;
}) {
    const locale = await getLocale();
    const all = MESSAGES[locale];
    const messages: PartialMessages = {};
    for (const name of ns) (messages as Record<string, unknown>)[name] = all[name];

    return (
        <I18nProvider locale={locale} messages={messages}>
            {children}
        </I18nProvider>
    );
}
