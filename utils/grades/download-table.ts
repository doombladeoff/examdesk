/** Сохраняет файл .xlsx на компьютер. name: без расширения. */
export function downloadTable(name: string, file: Blob) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    // Этих знаков в имени файла в Windows не бывает
    link.download = `${name.replace(/[<>:"/\\|?*]/g, " ").replace(/\s+/g, " ").trim() || "table"}.xlsx`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
