/** waiting: изменение ждёт паузы. failed: не сохранилось, попытка повторится сама. */
export type SaveState = "idle" | "waiting" | "saving" | "saved" | "failed";

/** Изменения идут подряд: сохраняется то, что накопилось к паузе. */
const SAVE_DELAY = 600;
/** Паузы между попытками. Последняя повторяется, пока страница открыта. */
const RETRY_DELAYS = [2_000, 5_000, 15_000, 30_000];

type Options<T> = {
    save: (value: T) => Promise<void>;
    /** Соединяет ещё не сохранённое с более новым изменением. */
    merge: (older: T, newer: T) => T;
    onState: (state: SaveState) => void;
    /** Есть ли несохранённое. */
    onUnsaved: (unsaved: boolean) => void;
};

/**
 * Очередь сохранения. Отправляет изменения по одному, в том порядке, в каком их внесли.
 * Неудачное не теряется: оно соединяется со следующими и отправляется снова.
 */
export function createSaveQueue<T>({ save, merge, onState, onUnsaved }: Options<T>) {
    let pending: { value: T } | null = null;
    let running: Promise<boolean> | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let open = true;

    const join = (older: { value: T } | null, newer: { value: T } | null) =>
        older && newer ? { value: merge(older.value, newer.value) } : older ?? newer;

    async function send() {
        while (pending) {
            const current = pending;
            pending = null;
            onState("saving");
            try {
                await save(current.value);
                failures = 0;
            }
            catch {
                pending = join(current, pending);
                const last = failures >= RETRY_DELAYS.length - 1;
                clearTimeout(timer);
                if (open || !last) timer = setTimeout(flush, RETRY_DELAYS[Math.min(failures, RETRY_DELAYS.length - 1)]);
                // Со страницы ушли, а сохранить так и не вышло: предупреждать уже некого
                else onUnsaved(false);
                failures++;
                onState("failed");
                return false;
            }
        }
        clearTimeout(timer);
        onUnsaved(false);
        onState("saved");
        return true;
    }

    /** Отправляет всё сразу и ждёт ответа. false: что-то осталось несохранённым. */
    function flush(): Promise<boolean> {
        clearTimeout(timer);
        if (running) return running;
        if (!pending) return Promise.resolve(true);
        running = send().finally(() => {
            running = null;
        });
        return running;
    }

    return {
        add(value: T) {
            pending = join(pending, { value });
            onUnsaved(true);
            if (!running) onState("waiting");
            clearTimeout(timer);
            timer = setTimeout(flush, SAVE_DELAY);
        },
        flush,
        /** Открыта ли страница с этими изменениями. Уход с неё отправляет всё, не дожидаясь паузы. */
        setOpen(next: boolean) {
            open = next;
            if (!next) void flush();
        },
    };
}
