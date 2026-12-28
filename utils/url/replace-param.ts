/** Меняет параметр в адресе открытой страницы без запроса к серверу и новой записи в истории. null убирает его. */
export function replaceParam(name: string, value: string | null) {
    const url = new URL(window.location.href);
    if (value === null) url.searchParams.delete(name);
    else url.searchParams.set(name, value);
    window.history.replaceState(null, "", url);
}
