import { Skeleton, sk } from "@/components/ui/skeleton";

/** Капсула по размеру меню администратора: без скачка при загрузке. */
export function DashboardNavSkeleton() {
    return <Skeleton className={sk.navCapsule} />;
}
