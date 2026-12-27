import { cn } from "@/utils/styles/cn";
import { googlePhoto } from "@/utils/images/google-photo";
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

// Размер на экране в пикселях. Для чётких экранов srcSet просит картинку в 2 и 3 раза больше
const PX: Record<Size, number> = { sm: 32, md: 40, xl: 88 };

export function Avatar({
    name,
    email = "",
    photo,
    size = "md",
    tone = "solid",
    eager = false,
}: Props) {
    const px = PX[size];
    const src = googlePhoto(photo, px);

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
            {src && (
                // Не next/image: его код (около 7 КБ) попадал бы на каждую страницу ради маленького фото
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    // loading до src: иначе браузер успеет начать загрузку сразу
                    loading={eager ? "eager" : "lazy"}
                    srcSet={`${googlePhoto(photo, px * 2)} 2x, ${googlePhoto(photo, px * 3)} 3x`}
                    src={src}
                    width={px}
                    height={px}
                    alt=""
                    className={styles.image}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    fetchPriority={eager && size === "xl" ? "high" : "auto"}
                />
            )}
        </span>
    );
}
