import Image from "next/image";
import type { Student } from "@/types/student";
import { getInitials } from "@/utils/name";
import styles from "./student-profile.module.css";

type Props = {
  photo?: string | null;
  name: Student["name"];
  email: Student["email"];
};

export function Avatar({ photo, name, email }: Props) {
  return (
    <span className={styles.avatar} aria-hidden>
      {getInitials(name, email)}
      {photo && (
        <Image
          src={photo}
          width={88}
          height={88}
          quality={75}
          alt=""
          className={styles.avatarImage}
          loading="eager"
        />
      )}
    </span>
  );
}
