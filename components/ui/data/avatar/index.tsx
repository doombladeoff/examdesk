import Image from "next/image";
import { cn } from "@/utils/styles/cn";
import { getInitials } from "@/utils/text/name";
import styles from "./avatar.module.css";

type Size = "sm" | "md" | "xl";

type Props = {
    name: string;
    email?: string;
    /** Фото из аккаунта. Без него показываются инициалы. */
    photo?: string | null;
    size?: Size;
    tone?: "solid" | "soft";
    /** Аватар на первом экране: грузится сразу и с высоким приоритетом. */
    eager?: boolean;
};

// Ширина запрашиваемой картинки равна размеру на экране в пикселях
const PX: Record<Size, number> = { sm: 32, md: 40, xl: 88 };

export function Avatar({
    name,
    email = "",
    photo,
    size = "md",
    tone = "solid",
    eager = false,
}: Props) {
    return (
        <span
            className={cn(
                styles.avatar,
                styles[size],
                tone === "soft" && styles.soft,
            )}
            aria-hidden
        >
            {getInitials(name, email)}
            {photo && (
                <Image
                    src={photo}
                    width={PX[size]}
                    height={PX[size]}
                    quality={size === "xl" ? 75 : 50}
                    alt=""
                    className={styles.image}
                    loading={eager ? "eager" : "lazy"}
                    fetchPriority={eager && size === "xl" ? "high" : "auto"}
                />
            )}
        </span>
    );
}
