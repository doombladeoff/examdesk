"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { FileText } from "lucide-react";
import { cn } from "@/utils/cn";
import styles from "./pdf-viewer.module.css";

type Props = {
  /** Id файла в Google Drive: ключ кеша, при смене ссылки браузер берёт новый PDF. */
  fileId: string;
  /** Id документа студента. Нужен только администратору; у студента свой билет. */
  uid?: string;
};

function Placeholder({ onLoad }: { onLoad?: () => void }) {
  return (
    <div className={cn(styles.placeholder, "fade-in")}>
      {onLoad ? (
        <button type="button" className="btn btn-secondary" onClick={onLoad}>
          <FileText size={16} aria-hidden />
          Показать предпросмотр
        </button>
      ) : (
        <span className="muted" role="status">
          Загрузка билета…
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
  { children: ReactNode },
  { failed: boolean; attempt: number }
> {
  state = { failed: false, attempt: 0 };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) {
      // key: после «Повторить» просмотрщик монтируется заново и запрашивает PDF ещё раз
      return <div key={this.state.attempt}>{this.props.children}</div>;
    }

    return (
      <div className={styles.placeholder} role="alert">
        <div className={styles.failed}>
          <p>Не удалось загрузить предпросмотр. Билет можно открыть по ссылке.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              this.setState((s) => ({ failed: false, attempt: s.attempt + 1 }))
            }
          >
            Повторить
          </button>
        </div>
      </div>
    );
  }
}

// react-pdf и pdfjs (~200 КБ gzip, плюс воркер) не входят в страницу:
// чанк запрашивается, только когда дошло до рендера <PdfViewer>.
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
export default function TicketPreview({ fileId, uid }: Props) {
  const [load, setLoad] = useState(false);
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

  const params = new URLSearchParams({ v: fileId });
  if (uid) params.set("uid", uid);

  return (
    <div ref={ref}>
      {load ? (
        <PreviewBoundary>
          <PdfViewer src={`/api/ticket-pdf?${params}`} />
        </PreviewBoundary>
      ) : (
        <Placeholder onLoad={() => setLoad(true)} />
      )}
    </div>
  );
}
