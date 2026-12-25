"use client";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { ExternalLink, FileWarning, Maximize2, Minimize2 } from "lucide-react";
import { createPreviewPdf } from "@/lib/preview-pdf";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/cn";
import styles from "./pdf-viewer.module.css";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url,
).toString();

export default function PdfViewer({ src, pageNumber = 1, allowOpenExternal, onOpenExternal }: {
    src: string;
    pageNumber?: number;
    allowOpenExternal?: boolean;
    onOpenExternal?: () => void;
}) {
    const { t } = useI18n();
    const [full, setFull] = useState(false);
    const [width, setWidth] = useState(0);
    const [viewportHeight, setViewportHeight] = useState(0);
    const [aspectRatio, setAspectRatio] = useState(1 / Math.SQRT2);
    const ref = useRef<HTMLDivElement>(null);
    const pageRef = useRef<HTMLDivElement>(null);
    const dimensions = useRef<{ width: number; height: number } | null>(null);
    const [rendered, setRendered] = useState(false);
    const [opening, setOpening] = useState(false);
    const [openError, setOpenError] = useState(false);
    const [pageCount, setPageCount] = useState<number | null>(null);
    const [loadFailed, setLoadFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const validNumber = Number.isSafeInteger(pageNumber) && pageNumber > 0;
    const missingPage = !validNumber || (pageCount !== null && pageNumber > pageCount);

    function retry() {
        setLoadFailed(false);
        setPageCount(null);
        setRendered(false);
        dimensions.current = null;
        setAttempt(value => value + 1);
    }

    async function openPage() {
        const canvas = pageRef.current?.querySelector("canvas");
        const size = dimensions.current;
        if (!canvas || !size) return;
        const tab = window.open("", "_blank");
        if (!tab) {
            setOpenError(true);
            return;
        }
        tab.opener = null;
        setOpening(true);
        setOpenError(false);
        try {
            const pdf = await createPreviewPdf(canvas, size.width, size.height);
            const url = URL.createObjectURL(pdf);
            tab.location.replace(url);
            onOpenExternal?.();
            setTimeout(() => URL.revokeObjectURL(url), 60_000);
        }
        catch {
            tab.close();
            setOpenError(true);
        }
        finally { setOpening(false); }
    }

    // ширина страницы подстраивается под контейнер
    useEffect(() => {
        const observer = new ResizeObserver(([entry]) =>
            setWidth(entry.contentRect.width));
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
                {allowOpenExternal && (
                    <Button type="button" variant="secondary" disabled={!rendered || opening || missingPage} onClick={openPage}>
                        <ExternalLink size={16} aria-hidden />
                        {t("profile.preview.openExternal")}
                    </Button>
                )}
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

            {loadFailed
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
                            file={src}
                            onLoadSuccess={pdf => setPageCount(pdf.numPages)}
                            onLoadError={() => setLoadFailed(true)}
                            loading={t("profile.preview.loading")}
                            error={null}
                        >
                            {missingPage
                                ? <TicketError message={t("profile.preview.ticketError")} />
                                : pageCount === null
                                    ? null
                                    : (
                                            <div ref={pageRef}>
                                                <Page
                                                    pageNumber={pageNumber}
                                                    onLoadSuccess={(page) => {
                                                        const size = page.getViewport({ scale: 1 });
                                                        dimensions.current = size;
                                                        setAspectRatio(size.width / size.height);
                                                    }}
                                                    onRenderSuccess={() => setRendered(true)}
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
                                            </div>
                                        )}
                        </Document>
                    )}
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
