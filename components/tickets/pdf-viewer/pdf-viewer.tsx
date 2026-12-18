"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { cn } from "@/utils/cn";
import styles from "./pdf-viewer.module.css";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export default function PdfViewer({ ticketNumber }: { ticketNumber: number }) {
  const [pages, setPages] = useState(0);
  const [full, setFull] = useState(false);
  const [width, setWidth] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  // ширина страницы подстраивается под контейнер
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  // выход по Escape
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [full]);

  return (
    <div ref={ref} className={cn(styles.viewer, "fade-in", full && styles.full)}>
      <button
        type="button"
        className={cn("btn btn-primary", styles.toggle)}
        onClick={() => setFull((v) => !v)}
      >
        {full ? "Закрыть" : "На весь экран"}
      </button>

      <Document
        file="/api/ticket-pdf"
        onLoadSuccess={({ numPages }) => setPages(numPages)}
        loading="Загрузка билета…"
        error="Не удалось открыть PDF."
      >
        <Page
          pageNumber={1}
          width={Math.min(width, full ? 1100 : 700) || undefined}
          className={styles.page}
          renderTextLayer={false}
          renderAnnotationLayer={false}
        />
      </Document>
    </div>
  );
}
