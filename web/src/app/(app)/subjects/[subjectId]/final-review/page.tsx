import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { NotFoundState } from "@/components/ui/States";
import { SubjectTabs } from "@/components/content/SubjectTabs";
import { subjectTabs } from "@/components/content/subjectTabs.config";
import { FINAL_REVIEW_TAB_TITLE, finalReviewForSubject, finalReviewSrc } from "@/content/finalReview";

/**
 * «النهائي» — the interactive final-review workspace (public/final-review.html,
 * canonical copy at the repo root) shown inside the subject shell. The page keeps
 * its own progress and error log in the learner's browser (localStorage, same origin).
 */
export default async function FinalReviewPage({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = await params;
  const review = finalReviewForSubject(subjectId);
  if (!review) return <NotFoundState message="تبويب النهائي غير متاح لهذه المادة." />;
  return <section dir="rtl">
    <Breadcrumbs items={[{ label: "المواد الدراسية", href: "/subjects" }, { label: review.subjectTitle, href: `/subjects/${subjectId}` },
      { label: FINAL_REVIEW_TAB_TITLE }]} />
    <h1 className="page-heading">{FINAL_REVIEW_TAB_TITLE}: {review.subjectTitle}</h1>
    <p className="page-subheading">دليل المراجعة التفاعلي: شرح المحاور، والمعلم الشخصي، والأسئلة المتدرجة، والورقة النموذجية، والملخص، وسجل الأخطاء.</p>
    <SubjectTabs tabs={subjectTabs(subjectId)} activeKey="final-review" />
    <iframe src={finalReviewSrc(review.sections)} title={`${FINAL_REVIEW_TAB_TITLE} — ${review.subjectTitle}`} className="final-review-frame" />
  </section>;
}
