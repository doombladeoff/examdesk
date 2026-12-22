import { createElement, type HTMLAttributes, type ReactElement } from "react";

export type TypographyType = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "body" | "body-sm" | "body-xs" | "code";
type Element = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "span" | "div" | "code";
type Props = HTMLAttributes<HTMLElement> & {
    type?: TypographyType;
    as?: Element;
    align?: "start" | "center" | "end" | "justify";
    color?: "default" | "muted";
    weight?: "normal" | "medium" | "semibold" | "bold";
    truncate?: boolean;
    render?: (props: HTMLAttributes<HTMLElement> & { "data-typography": TypographyType }) => ReactElement;
};

export function Typography({ type = "body", as, align, color, weight, truncate, render, ...props }: Props) {
    const tag = as ?? (type.startsWith("h") || type === "code" ? type : "p");
    const attributes = {
        ...props,
        "data-typography": type,
        "data-text-align": align,
        "data-text-color": color,
        "data-text-weight": weight,
        "data-text-truncate": truncate || undefined,
    };
    return render ? render(attributes) : createElement(tag, attributes);
}

function Heading({ level = 2, ...props }: Omit<Props, "type"> & { level?: 1 | 2 | 3 | 4 | 5 | 6 }) {
    return <Typography {...props} type={`h${level}`} />;
}

function Paragraph({ size = "base", ...props }: Omit<Props, "type"> & { size?: "base" | "sm" | "xs" }) {
    return <Typography {...props} type={size === "base" ? "body" : `body-${size}`} />;
}

function Code(props: Omit<Props, "type">) {
    return <Typography {...props} type="code" />;
}

function Prose(props: HTMLAttributes<HTMLDivElement>) {
    return <div {...props} data-typography-prose />;
}

Typography.Heading = Heading;
Typography.Paragraph = Paragraph;
Typography.Code = Code;
Typography.Prose = Prose;
