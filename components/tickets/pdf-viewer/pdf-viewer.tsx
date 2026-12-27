"use client";

import { Button } from "@/components/ui/actions/button";
import { Typography } from "@/components/ui/typography";
import { useEffect, useMemo, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { ExternalLink, FileWarning, Maximize2, Minimize2 } from "lucide-react";
import { TICKET_PREVIEW_HEADER } from "@/lib/tickets/constants";
import { createPreviewPdf } from "@/lib/pdf/preview-pdf";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/styles/cn";
import { pdfWorkerUrl } from "./pdf-worker";
import styles from "./pdf-viewer.module.css";

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl();

/** С запасом: на компьютере полоса прокрутки занимает 15–17 px. */
const SCROLLBAR_WIDTH = 20;

/** Показывает билет: сервер присылает PDF из одной страницы, 404 значит, что страницы с этим номером нет. */
export default function PdfViewer({ src, allowOpenExternal, onOpenExternal }: {
    src: string;
    allowOpenExternal?: boolean;
    onOpenExternal?: () => void;
}) {
    const { t } = useI18n();
    const [full, setFull] = useState(false);
    const [width, setWidth] = useState(0);
    const [viewportHeight, setViewportHeight] = useState(0);
    const [aspectRatio, setAspectRatio] = useState(1 / Math.SQRT2);
    const ref = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [rendered, setRendered] = useState(false);
    /** PDF для новой вкладки. */
    const [pdfUrl, setPdfUrl] = useState<string | null>(null);
    const pdfPixels = useRef(0);
    const [openError, setOpenError] = useState(false);
    const [missingPage, setMissingPage] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    // Тот же объект между рендерами: иначе файл загружался бы заново
    const file = useMemo(() => ({ url: src, httpHeaders: { [TICKET_PREVIEW_HEADER]: "1" } }), [src]);

    function retry() {
        setLoadFailed(false);
        setRendered(false);
        setAttempt(value => value + 1);
    }

    /**
     * PDF готов до нажатия, поэтому кнопка это обычная ссылка. Адрес намеренно не отзываем: иначе вкладка
     * с билетом не переживёт обновления, а Edge ещё и усыпляет вкладки. Память освободится вместе со страницей.
     */
    async function preparePdf(width: number, height: number) {
        const canvas = canvasRef.current;
        // Новый файл нужен, только если страница нарисована крупнее
        if (!allowOpenExternal || !canvas || canvas.width <= pdfPixels.current) return;
        const pixels = canvas.width;
        pdfPixels.current = pixels;
        try {
            const url = URL.createObjectURL(await createPreviewPdf(canvas, width, height));
            if (pdfPixels.current !== pixels) return URL.revokeObjectURL(url);
            setPdfUrl(url);
            setOpenError(false);
        }
        catch {
            pdfPixels.current = 0;
            setOpenError(true);
        }
    }

    // ширина страницы подстраивается под контейнер
    useEffect(() => {
        const observer = new ResizeObserver(([{ contentRect: { width: next } }]) =>
            // Лист сам включает и выключает полосу прокрутки: из-за неё он перерисовывался бы без конца
            setWidth(prev => next > prev && next - prev <= SCROLLBAR_WIDTH ? prev : next));
        observer.observe(ref.current!);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const resize = () => setViewportHeight(window.innerHeight);
        resize();
        window.addEventListener("resize", resize);
        return () => window.removeEventListener("resize", resize);
    }, []);

    // выход по Escape
    useEffect(() => {
        if (!full) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKey);
        };
    }, [full]);

    return (
        <div ref={ref} className={cn(styles.viewer, "fade-in", full && styles.full)}>
            <div className={styles.actions}>
                {allowOpenExternal && (pdfUrl
                    ? (
                            <a className="btn btn-secondary" href={pdfUrl} target="_blank" rel="noopener" onClick={onOpenExternal}>
                                <ExternalLink size={16} aria-hidden />
                                {t("profile.preview.openExternal")}
                            </a>
                        )
                    : (
                            <Button type="button" variant="secondary" disabled>
                                <ExternalLink size={16} aria-hidden />
                                {t("profile.preview.openExternal")}
                            </Button>
                        ))}
                <Button
                    type="button"
                    variant="secondary"
                    className={styles.toggle}
                    isIconOnly
                    aria-label={full ? t("common.close") : t("profile.preview.fullscreen")}
                    title={full ? t("common.close") : t("profile.preview.fullscreen")}
                    disabled={missingPage || loadFailed || !rendered}
                    onClick={() => setFull(v => !v)}
                >
                    {full ? <Minimize2 size={16} aria-hidden /> : <Maximize2 size={16} aria-hidden />}
                </Button>
            </div>
            {openError && <Typography type="body" role="alert" className="form-error">{t("profile.preview.openError")}</Typography>}

            {missingPage && <TicketError message={t("profile.preview.ticketError")} />}
            {!missingPage && (loadFailed
                ? (
                        <div role="alert" className={styles.pageError}>
                            <span className={styles.errorIcon} aria-hidden><FileWarning size={30} strokeWidth={1.7} /></span>
                            <span className={styles.errorMessage}>{t("profile.preview.failed")}</span>
                            <Button type="button" variant="secondary" onClick={retry}>{t("profile.preview.retry")}</Button>
                        </div>
                    )
                : (
                        <Document
                            key={attempt}
                            file={file}
                            onLoadError={(error) => {
                                if ((error as { status?: number }).status === 404) setMissingPage(true);
                                else setLoadFailed(true);
                            }}
                            loading={t("profile.preview.loading")}
                            error={null}
                        >
                            <Page
                                pageNumber={1}
                                canvasRef={canvasRef}
                                onLoadSuccess={(page) => {
                                    const size = page.getViewport({ scale: 1 });
                                    setAspectRatio(size.width / size.height);
                                }}
                                onRenderSuccess={(page) => {
                                    setRendered(true);
                                    const size = page.getViewport({ scale: 1 });
                                    void preparePdf(size.width, size.height);
                                }}
                                onLoadError={() => setLoadFailed(true)}
                                onRenderError={() => setLoadFailed(true)}
                                devicePixelRatio={Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1, 2)}
                                width={(full
                                    ? Math.max(1, Math.min(width, 1100, (viewportHeight - 112) * aspectRatio))
                                    : Math.min(width, 700)) || undefined}
                                className={styles.page}
                                renderTextLayer={false}
                                renderAnnotationLayer={false}
                            />
                        </Document>
                    ))}
        </div>
    );
}

function TicketError({ message }: { message: string }) {
    return (
        <div role="alert" className={styles.pageError}>
            <span className={styles.errorIcon} aria-hidden><FileWarning size={30} strokeWidth={1.7} /></span>
            <span className={styles.errorMessage}>{message}</span>
        </div>
    );
}
