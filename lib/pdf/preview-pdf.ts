/** Создаёт одностраничный PDF из изображения страницы предпросмотра. */
export async function createPreviewPdf(canvas: HTMLCanvasElement, width: number, height: number): Promise<Blob> {
    // До первого ожидания: потом страница может перерисоваться, и размер не совпадёт с картинкой
    const { width: pixelWidth, height: pixelHeight } = canvas;
    const jpeg = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Canvas export failed")), "image/jpeg", 0.98));
    const image = await jpeg.arrayBuffer();
    const encoder = new TextEncoder();
    const parts: BlobPart[] = [];
    const offsets = [0];
    let length = 0;
    const append = (value: string | ArrayBuffer) => {
        const bytes = typeof value === "string" ? encoder.encode(value).buffer as ArrayBuffer : value;
        parts.push(bytes);
        length += bytes.byteLength;
    };
    const object = (id: number, body: string) => {
        offsets[id] = length;
        append(`${id} 0 obj\n${body}\nendobj\n`);
    };
    append("%PDF-1.4\n");
    object(1, "<< /Type /Catalog /Pages 2 0 R >>");
    object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    object(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
    offsets[4] = length;
    append(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.byteLength} >>\nstream\n`);
    append(image);
    append("\nendstream\nendobj\n");
    const drawing = `q\n${width} 0 0 ${height} 0 0 cm\n/Im0 Do\nQ\n`;
    object(5, `<< /Length ${encoder.encode(drawing).byteLength} >>\nstream\n${drawing}endstream`);
    const xref = length;
    append("xref\n0 6\n0000000000 65535 f \n");
    for (let i = 1; i <= 5; i++) append(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
    append(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, { type: "application/pdf" });
}
