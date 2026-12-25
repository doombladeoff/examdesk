export type TicketLink = {
    href: string; // безопасная ссылка для открытия
    embed: string | null; // адрес для iframe, если предпросмотр возможен
};

// Разбираем ссылку из базы. Возвращаем null, если это не http(s)-адрес.
export function parseTicketLink(raw: unknown): TicketLink | null {
    if (typeof raw !== "string" || !raw.trim()) return null;

    let url: URL;
    try {
        url = new URL(raw.trim());
    }
    catch {
        return null;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;

    // Google Drive: .../file/d/<id>/view, .../open?id=<id>, .../uc?id=<id>
    if (url.hostname === "drive.google.com") {
        const id
            = url.pathname.match(/\/file\/d\/([\w-]+)/)?.[1]
                ?? url.searchParams.get("id");
        if (id && /^[\w-]+$/.test(id)) {
            return {
                href: url.toString(),
                embed: `https://drive.google.com/file/d/${id}/preview`,
            };
        }
    }

    // Прямая ссылка на PDF
    if (url.pathname.toLowerCase().endsWith(".pdf")) {
        return { href: url.toString(), embed: url.toString() };
    }

    return { href: url.toString(), embed: null };
}

const DRIVE_FILE_EMBED = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/;

/**
 * Id файла Google Drive, если по ссылке возможен предпросмотр PDF
 * (его отдаёт /api/ticket-pdf), иначе null. Одна проверка для страницы
 * и для маршрута: страница не подгружает просмотрщик там, где маршрут ответил бы 404.
 */
export function getDriveFileId(raw: unknown): string | null {
    return parseTicketLink(raw)?.embed?.match(DRIVE_FILE_EMBED)?.[1] ?? null;
}
