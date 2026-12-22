import type { CSSProperties } from "react";

/**
 * Порядковый номер для каскадного появления (.fade-in в globals.css):
 * <li className="fade-in" style={stagger(index)} />
 */
export function stagger(index: number): CSSProperties {
    return { "--i": index } as CSSProperties;
}
