import type { Login } from "@/types/login";

/** Порядок важен: Edge и Opera называют себя ещё и Chrome, а Chrome ещё и Safari. */
const BROWSERS: [RegExp, string][] = [
    [/Edg(e|A|iOS)?\//, "Edge"],
    [/OPR\/|OPiOS\/|OPT\//, "Opera"],
    [/SamsungBrowser\//, "Samsung Internet"],
    [/YaBrowser\//, "Yandex"],
    [/Firefox\/|FxiOS\//, "Firefox"],
    [/Chrome\/|CriOS\//, "Chrome"],
    [/Version\/.*Safari\//, "Safari"],
];
const SYSTEMS: [RegExp, string][] = [
    [/iPhone|iPod/, "iPhone"],
    [/iPad/, "iPad"],
    [/Android/, "Android"],
    [/Windows/, "Windows"],
    [/CrOS/, "ChromeOS"],
    [/Macintosh/, "macOS"],
    [/Linux/, "Linux"],
];

const MAX_LENGTH = 100;
const find = (names: [RegExp, string][], text: string) => names.find(([pattern]) => pattern.test(text))?.[1] ?? "";

function decode(value: string) {
    try {
        return decodeURIComponent(value);
    }
    catch { return value; }
}

/** Откуда пришёл запрос: браузер и устройство называет он сам, адрес и место добавляет Vercel. */
export function readLoginSource(headers: Pick<Headers, "get">): Omit<Login, "at"> {
    const read = (name: string) => (headers.get(name) ?? "").trim();
    const agent = read("user-agent");
    const country = read("x-vercel-ip-country").toUpperCase();
    return {
        browser: find(BROWSERS, agent),
        system: find(SYSTEMS, agent),
        ip: (read("x-real-ip") || read("x-forwarded-for").split(",")[0].trim()).replace(/^::ffff:/, "").slice(0, MAX_LENGTH),
        city: decode(read("x-vercel-ip-city")).slice(0, MAX_LENGTH),
        country: /^[A-Z]{2}$/.test(country) ? country : "",
    };
}

/** «Kharkiv, Україна». Пустая строка, если место неизвестно. */
export function formatPlace({ city, country }: Pick<Login, "city" | "country">, locale: string) {
    const name = country && new Intl.DisplayNames(locale, { type: "region", fallback: "code" }).of(country);
    return [city, name].filter(Boolean).join(", ");
}
