import type { uk } from "./messages/uk";

/** Форма множественного числа: берётся по правилам языка (Intl.PluralRules). */
export type PluralForms = {
    one?: string;
    few?: string;
    many?: string;
    other: string;
};

/**
 * Тип словаря выводится из украинского (он эталонный). Значение либо строка,
 * либо PluralForms: у украинского и русского три формы, у английского две,
 * поэтому few и many необязательны.
 */
type Widen<T> = T extends string
    ? string
    : T extends { other: string }
        ? PluralForms
        : { [K in keyof T]: Widen<T[K]> };

export type Messages = Widen<typeof uk>;
export type Namespace = keyof Messages;
export type PartialMessages = { [K in keyof Messages]?: Messages[K] };

type StringKeys<T> = {
    [K in keyof T & string]: T[K] extends string
        ? K
        : T[K] extends PluralForms
            ? never
            : T[K] extends object
                ? `${K}.${StringKeys<T[K]>}`
                : never;
}[keyof T & string];

type PluralKeys<T> = {
    [K in keyof T & string]: T[K] extends string
        ? never
        : T[K] extends PluralForms
            ? K
            : T[K] extends object
                ? `${K}.${PluralKeys<T[K]>}`
                : never;
}[keyof T & string];

/** Ключ строки, например "shell.nav.profile". Опечатка в ключе это ошибка компиляции. */
export type MessageKey = StringKeys<Messages>;
export type PluralKey = PluralKeys<Messages>;
export type Params = Record<string, string | number>;
