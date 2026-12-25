type Entry<T> = { value: Promise<T | null>; expires: number };

/**
 * Небольшой кеш в памяти процесса для данных, которые запрашивают очень часто.
 * На Vercel (Fluid compute) один процесс обслуживает много запросов сразу.
 * У каждого процесса свой кеш, поэтому ttlMs это и есть предел устаревания.
 * Параллельные запросы ждут одну загрузку; null и ошибки не запоминаются.
 */
export function createTtlCache<T>({ ttlMs, maxEntries = 1000, now = Date.now }: {
    ttlMs: number;
    maxEntries?: number;
    now?: () => number;
}) {
    const entries = new Map<string, Entry<T>>();

    return {
        get(key: string, load: () => Promise<T | null>): Promise<T | null> {
            const hit = entries.get(key);
            if (hit && hit.expires > now()) return hit.value;

            const entry: Entry<T> = { value: load(), expires: now() + ttlMs };
            const forget = () => {
                if (entries.get(key) === entry) entries.delete(key);
            };
            entries.delete(key);
            entries.set(key, entry);
            entry.value.then((value) => {
                if (value === null) forget();
            }, forget);

            if (entries.size > maxEntries) entries.delete(entries.keys().next().value!);
            return entry.value;
        },
        delete(key: string) {
            entries.delete(key);
        },
    };
}
