import { isEmail, MAX_EMAIL, normalizeEmail } from "@/utils/validation/exam-validation";

const LABEL = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

/** В этих доменах почту заводит кто угодно: разрешив такой домен, сайт открыли бы всем. */
const PUBLIC_DOMAINS = new Set((
    "gmail.com googlemail.com outlook.com hotmail.com live.com msn.com icloud.com me.com "
    + "mac.com yahoo.com ymail.com aol.com proton.me protonmail.com pm.me gmx.com "
    + "gmx.net mail.com zoho.com tutanota.com ukr.net i.ua meta.ua email.ua "
    + "bigmir.net online.ua mail.ru bk.ru list.ru inbox.ru yandex.ru ya.ru "
    + "yandex.com yandex.ua rambler.ru"
).split(" "));

/** Домен почты вместе с «@»: так домены записаны в списке. */
export function domainOf(email: string) {
    return email.slice(email.lastIndexOf("@"));
}

export function isDomain(address: string) {
    return address.startsWith("@");
}

export function isPublicDomain(address: string) {
    return PUBLIC_DOMAINS.has(address.slice(1));
}

/** Почта или домен в том виде, в каком они хранятся: «name@khnu.ua», «@khnu.ua». Домен можно ввести и без «@». null: это ни то ни другое. */
export function readAddress(value: unknown): string | null {
    const address = normalizeEmail(value);
    if (isEmail(address)) return address;
    const domain = address.replace(/^@/, "");
    const labels = domain.split(".");
    if (domain.length >= MAX_EMAIL || labels.length < 2 || !labels.every(label => LABEL.test(label))) return null;
    return `@${domain}`;
}
