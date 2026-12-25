import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/styles/cn";

type Variant =
    | "default"
    | "primary"
    | "secondary"
    | "tertiary"
    | "outline"
    | "ghost"
    | "danger"
    | "danger-soft"
    | "inverse";
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    size?: "sm" | "md" | "lg";
    fullWidth?: boolean;
    isDisabled?: boolean;
    isPending?: boolean;
    isIconOnly?: boolean;
    unstyled?: boolean;
    ref?: Ref<HTMLButtonElement>;
    children: ReactNode;
};

export function Button({
    variant = "default",
    size = "md",
    fullWidth,
    isDisabled,
    isPending,
    unstyled,
    isIconOnly,
    disabled,
    className,
    children,
    ...props
}: Props) {
    const styles: Record<Variant, string> = {
        "default": "btn-default",
        "primary": "btn-primary",
        "secondary": "btn-secondary",
        "tertiary": "btn-tertiary",
        "outline": "btn-outline",
        "ghost": "btn-ghost",
        "danger": "btn-danger-fill",
        "danger-soft": "btn-danger",
        "inverse": "btn-inverse",
    };
    return (
        <button
            type="button"
            {...props}
            disabled={disabled || isDisabled || isPending}
            aria-busy={isPending || props["aria-busy"]}
            className={cn(
                !unstyled && "btn",
                !unstyled && styles[variant],
                !unstyled && size !== "md" && `btn-${size}`,
                !unstyled && fullWidth && "btn-full",
                !unstyled && isIconOnly && "btn-icon",
                className,
            )}
        >
            {isPending && <span className="btn-spinner" aria-hidden />}
            {children}
        </button>
    );
}
