/**
 * template.tsx пересоздаётся при каждой навигации, поэтому страница
 * мягко появляется (fade) при переходе между разделами. Это серверный
 * компонент: анимация на CSS, без JS и без ожидания гидратации.
 */
export default function Template({ children }: { children: React.ReactNode }) {
    return <div className="fade-in">{children}</div>;
}
