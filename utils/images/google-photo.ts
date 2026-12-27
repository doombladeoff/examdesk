const HOST = "lh3.googleusercontent.com";

/**
 * Адрес фото из аккаунта Google в нужном размере: сервер Google сам отдаёт
 * квадрат со стороной size. Для чужого или испорченного адреса null.
 */
export function googlePhoto(photo: string | null | undefined, size: number) {
    if (!photo || !URL.canParse(photo)) return null;
    const url = new URL(photo);
    if (url.protocol !== "https:" || url.hostname !== HOST) return null;

    // Старый вид адреса: размер отдельной папкой, …/s96-c/photo.jpg
    const folder = /\/s\d+(?:-[a-z]+)*\/(?=[^/]+$)/;
    if (folder.test(url.pathname)) return `${url.origin}${url.pathname.replace(folder, `/s${size}-c/`)}`;
    // Обычный: размер в конце, …=s96-c
    return `${url.origin}${url.pathname.replace(/=[^/=]*$/, "")}=s${size}-c`;
}
