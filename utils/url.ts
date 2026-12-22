export function isValidUrl(value: string) {
    try {
        const u = new URL(value);
        return u.protocol === "http:" || u.protocol === "https:";
    }
    catch {
        return false;
    }
}

/** Домен ссылки без www: для подписи под кнопкой. */
export function getHostname(value: string) {
    try {
        return new URL(value).hostname.replace(/^www\./, "");
    }
    catch {
        return null;
    }
}
