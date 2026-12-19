import { AnswersUpload } from "@/components/answers/answers-upload";
// import { requireAdmin } from "@/lib/auth";

export async function AnswersContent() {
  // await requireAdmin();
  return <AnswersUpload />;
}
