import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { NotFoundState } from "@/components/ui/States";
import { SubjectTabs } from "@/components/content/SubjectTabs";
import { subjectTabs } from "@/components/content/subjectTabs.config";
import { SUBJECT_STUDY_IDS } from "@/components/content/studyModules";
import { InnovationFinalSummary } from "@/components/content/InnovationFinalSummary";
import { innovationFinalSummary } from "@/content/innovationFinalSummary";

export default async function FinalExamSummaryPage({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = await params;
  if (subjectId !== SUBJECT_STUDY_IDS.innovation) return <NotFoundState message="هذا التبويب غير متاح لهذه المادة." />;
  return <section dir="rtl">
    <Breadcrumbs items={[{ label: "المواد الدراسية", href: "/subjects" }, { label: "الابتكار وإدارة المشاريع", href: `/subjects/${subjectId}` }, { label: innovationFinalSummary.title }]} />
    <h1 className="page-heading">{innovationFinalSummary.title}</h1>
    <p className="page-subheading">الابتكار وإدارة المشاريع — {innovationFinalSummary.lectures.length} محاضرات في ملخص واحد معتمد.</p>
    <SubjectTabs tabs={subjectTabs(subjectId)} activeKey="final-exam-summary" />
    <InnovationFinalSummary />
  </section>;
}
