type State = {
    /** Билет уже можно открыть. */
    canOpen: boolean;
    /** День экзамена YYYY-MM-DD или null, если не указан. */
    date: string | null;
    today: string;
};

/**
 * Загружать ли просмотр билета заранее. За несколько дней до экзамена
 * и после него студенту он не понадобится: трафик не тратим.
 */
export function shouldPreloadViewer({ canOpen, date, today }: State) {
    return canOpen || date === null || date === today;
}
