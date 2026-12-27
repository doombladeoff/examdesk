"use client";

import { Button } from "@/components/ui/actions/button";
import { Typography } from "@/components/ui/typography";
import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { FileText } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/styles/cn";
import styles from "./pdf-viewer.module.css";

type Props = {
    /** Отпечаток ссылки и номера билета: когда он меняется, PDF загружается заново. */
    version: string;
    /** Id документа студента. Нужен только администратору; у студента свой билет. */
    uid?: string;
    examId?: string;
    /** Загружать сразу, без ожидания прокрутки (студент уже нажал «Открыть билет»). */
    immediate?: boolean;
    /** Страница с этим же билетом для отдельной вкладки. */
    externalHref?: string;
    onOpenExternal?: () => void;
};

function Placeholder({ onLoad }: { onLoad?: () => void }) {
    const { t } = useI18n();

    return (
        <div className={cn(styles.placeholder, "fade-in")}>
            {onLoad
                ? (
                        <Button type="button" variant="secondary" onClick={onLoad}>
                            <FileText size={16} aria-hidden />
                            {t("profile.preview.show")}
                        </Button>
                    )
                : (
                        <span className="muted" role="status">
                            {t("profile.preview.loading")}
                        </span>
                    )}
        </div>
    );
}

/**
 * Сбой при получении PDF (файл закрыт на Drive, лимит, истекла сессия) pdfjs
 * бросает как исключение при рендере. Без границы ошибок оно роняет всю
 * страницу профиля. Здесь сбой остаётся внутри блока предпросмотра.
 */
class PreviewBoundary extends Component<
    // Тексты приходят пропсами: у классового компонента нет хуков перевода
    { children: ReactNode; failedText: string; retryText: string },
    { failed: boolean; attempt: number; reload: boolean }
> {
    state = { failed: false, attempt: 0, reload: false };

    static getDerivedStateFromError(error: Error) {
        const reload = error.name === "ChunkLoadError"
            || /loading (?:chunk|css chunk)|failed to (?:fetch|load) dynamically imported module|importing a module script failed/i.test(error.message);
        return { failed: true, reload };
    }

    render() {
        if (!this.state.failed) {
            // key: после «Повторить» просмотрщик монтируется заново и запрашивает PDF ещё раз
            return <div key={this.state.attempt}>{this.props.children}</div>;
        }

        return (
            <div className={styles.placeholder} role="alert">
                <div className={styles.failed}>
                    <Typography type="body">{this.props.failedText}</Typography>
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                            if (this.state.reload) {
                                window.location.reload();
                                return;
                            }
                            this.setState(s => ({ failed: false, attempt: s.attempt + 1 }));
                        }}
                    >
                        {this.props.retryText}
                    </Button>
                </div>
            </div>
        );
    }
}

// react-pdf и pdfjs (~200 КБ gzip, плюс воркер) не входят в страницу:
// чанк запрашивается, только когда дошло до рендера <PdfViewer>
// (студенту в день экзамена раньше, см. usePreloadViewer).
const PdfViewer = dynamic(() => import("./pdf-viewer"), {
    ssr: false,
    loading: () => <Placeholder />,
});

/**
 * Ленивый предпросмотр билета. Пока блок не виден, на странице только лёгкая
 * заглушка той же высоты (без скачка вёрстки). Просмотрщик и PDF начинают
 * грузиться, когда на экране оказалась хотя бы половина блока, либо по кнопке.
 * Запаса (rootMargin) нет намеренно: на типичном экране заголовок блока
 * выглядывает из-под первого экрана, и с запасом загрузка стартовала бы сразу.
 */
export default function TicketPreview({ version, uid, examId, immediate, externalHref, onOpenExternal }: Props) {
    const { t } = useI18n();
    const [load, setLoad] = useState(Boolean(immediate));
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = ref.current;
        // Без IntersectionObserver остаётся кнопка в заглушке
        if (load || !el || !("IntersectionObserver" in window)) return;

        const observer = new IntersectionObserver(
            ([entry]) => entry.isIntersecting && setLoad(true),
            { threshold: 0.5 },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [load]);

    const params = new URLSearchParams();
    if (uid) params.set("uid", uid);
    if (examId) params.set("examId", examId);

    return (
        <div ref={ref}>
            {load
                ? (
                        <PreviewBoundary
                            failedText={t("profile.preview.failed")}
                            retryText={t("profile.preview.retry")}
                        >
                            <PdfViewer key={version} src={`/api/ticket-pdf?${params}`} externalHref={externalHref} onOpenExternal={onOpenExternal} />
                        </PreviewBoundary>
                    )
                : (
                        <Placeholder onLoad={() => setLoad(true)} />
                    )}
        </div>
    );
}
