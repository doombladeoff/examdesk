import type { GroupStudent } from "@/types/group";
import styles from "./groups.module.css";

/** Имена и почты участников группы. */
export function GroupMembers({ students }: { students: GroupStudent[] }) {
    return (
        <ul className={styles.members}>
            {students.map(({ name, email }) => (
                <li key={email || name}>
                    <span className={styles.memberName}>{name || email}</span>
                    {name && email && <span className={styles.memberEmail}>{email}</span>}
                </li>
            ))}
        </ul>
    );
}
