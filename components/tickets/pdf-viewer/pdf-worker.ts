/**
 * Адрес обработчика PDF. Отдельно от просмотрщика, чтобы обработчик можно было
 * загрузить одновременно с ним: сам просмотрщик запрашивает его только при запуске.
 */
export function pdfWorkerUrl() {
    return new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
}
