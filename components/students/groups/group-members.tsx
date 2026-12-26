import type { GroupStudent } from "@/types/group";
import styles from "./groups.module.css";

/** Нумерованный список участников группы: имена и почты. */
export function GroupMembers({ students }: { students: GroupStudent[] }) {
    return (
        <ol className={styles.members}>
            {students.map(({ name, email }) => (
                <li key={email || name}>
                    <span className={styles.memberName}>{name || email}</span>
                    {name && email && <span className={styles.memberEmail}>{email}</span>}
                </li>
            ))}
        </ol>
    );
}
