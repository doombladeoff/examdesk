import { redirect } from "next/navigation";
import { AdminHome } from "@/components/home/admin-home";
import { RouteError } from "@/components/layout/route-error";
import { StudentCabinet } from "@/components/students/cabinet/student-cabinet";
import { getSession, verifiedEmail } from "@/lib/auth/session";
import { getOwnStudent } from "@/lib/students/students";

type Props = {
    searchParams: Promise<{ error?: string; page?: string }>;
};

export default async function Home({ searchParams }: Props) {
    const { error, page } = await searchParams;
    const session = await getSession();
    if (!session) redirect("/login");

    return (
        <>
            <RouteError code={error} />
            {session.isAdmin
                ? <AdminHome page={Number(page)} />
                : (
                        <StudentCabinet
                            email={verifiedEmail(session)}
                            student={getOwnStudent(session.uid, session.email, session.name)
                                .then(student => ({ ...student, photo: session.picture ?? student.photo }))}
                            examPath="/student/exam"
                        />
                    )}
        </>
    );
}
