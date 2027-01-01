import type { Metadata } from "next";
import { StudentCabinet } from "@/components/students/cabinet/student-cabinet";
import { ViewNotice } from "@/components/students/cabinet/view-notice";
import { PageStack } from "@/components/ui/layout/page-header";
import { getTranslator } from "@/i18n/server";
import { requireStudent } from "@/lib/students/require-student";
import { normalizeEmail } from "@/utils/validation/exam-validation";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("profile.view.title") };
}

/** Кабинет студента глазами преподавателя. Студент об этом не узнаёт: отметки о входе не ставятся. */
export default async function StudentViewPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [{ t }, student] = await Promise.all([getTranslator(), requireStudent(id)]);
    const profile = `/admin/students/${encodeURIComponent(id)}`;

    return (
        <PageStack>
            <ViewNotice back={{ href: profile, label: t("profile.view.back") }}>{t("profile.view.notice")}</ViewNotice>
            <StudentCabinet email={normalizeEmail(student.email)} student={Promise.resolve(student)} examPath={`${profile}/view/exam`} />
        </PageStack>
    );
}
