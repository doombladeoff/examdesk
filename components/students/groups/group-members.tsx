import type { GroupStudent } from "@/types/group";
import styles from "./groups.module.css";

/** Нумерованный список участников группы: имена, почты и исходные группы, если их несколько. */
export function GroupMembers({ students }: { students: GroupStudent[] }) {
    return (
        <ol className={styles.members}>
            {students.map(({ name, email, group }) => (
                <li key={email || name}>
                    <span className={styles.memberHead}>
                        <span className={styles.memberName}>{name || email}</span>
                        {group && <span className={styles.memberGroup}>{group}</span>}
                    </span>
                    {name && email && <span className={styles.memberEmail}>{email}</span>}
                </li>
            ))}
        </ol>
    );
}
