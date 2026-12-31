import { redirect } from "next/navigation";

/** Архив стал вкладкой списка экзаменов: старые ссылки ведут на неё. */
export default function ExamArchivePage() {
    redirect("/exam?tab=archive");
}
