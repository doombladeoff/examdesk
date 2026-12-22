import { INTL_TAG, type Locale } from "./config";
import type {
    MessageKey,
    Params,
    PartialMessages,
    PluralForms,
    PluralKey,
} from "./types";

export type Translator = {
    locale: Locale;
    /** Строка по ключу; {имя} в тексте заменяется значением из params. */
    t: (key: MessageKey, params?: Params) => string;
    /** Строка во множественном числе: форма выбирается по count, {n} подставляется само. */
    plural: (key: PluralKey, count: number, params?: Params) => string;
};

function lookup(messages: PartialMessages, key: string): unknown {
    let node: unknown = messages;
    for (const part of key.split(".")) {
        if (typeof node !== "object" || node === null) return undefined;
        node = (node as Record<string, unknown>)[part];
    }
    return node;
}

function fill(template: string, params?: Params) {
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in params ? String(params[name]) : match);
}

const rules = new Map<Locale, Intl.PluralRules>();
function pluralRules(locale: Locale) {
    let r = rules.get(locale);
    if (!r) rules.set(locale, (r = new Intl.PluralRules(INTL_TAG[locale])));
    return r;
}

/**
 * Работает и на сервере, и в браузере. messages может быть частью словаря
 * (только нужные разделы): если ключа нет, возвращается сам ключ, а в разработке
 * в консоль уходит предупреждение.
 */
export function createTranslator(
    locale: Locale,
    messages: PartialMessages,
): Translator {
    const missing = (key: string) => {
        if (process.env.NODE_ENV !== "production") {
            console.warn(`[i18n] нет перевода: ${key} (${locale})`);
        }
        return key;
    };

    return {
        locale,

        t(key, params) {
            const value = lookup(messages, key);
            return typeof value === "string" ? fill(value, params) : missing(key);
        },

        plural(key, count, params) {
            const value = lookup(messages, key);
            if (typeof value !== "object" || value === null) return missing(key);

            const forms = value as PluralForms;
            const form = pluralRules(locale).select(count);
            const template
                = (form in forms ? forms[form as keyof PluralForms] : undefined)
                    ?? forms.other;
            return fill(template, { n: count, ...params });
        },
    };
}
