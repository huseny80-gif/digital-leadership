import { redirect } from "next/navigation";

/** The final exam moved to a main subject tab; keep old bookmarks working. */
export default async function LegacyFinalExamPage({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = await params;
  redirect(`/subjects/${subjectId}/final-exam`);
}
