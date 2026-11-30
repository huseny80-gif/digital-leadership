import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { NotFoundState } from "@/components/ui/States";
import { SubjectTabs } from "@/components/content/SubjectTabs";
import { subjectTabs } from "@/components/content/subjectTabs.config";
import { SUBJECT_STUDY_IDS } from "@/components/content/studyModules";
import { ExamMaterialSections } from "@/components/exam-material/ExamMaterialSections";
import { InnovationFinalExam } from "@/components/exam-material/InnovationFinalExam";
import { innovationFinalExam } from "@/content/innovationFinalExam";

export default async function FinalExamPage({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = await params;
  if (subjectId !== SUBJECT_STUDY_IDS.innovation) return <NotFoundState message="الامتحان النهائي غير متاح لهذه المادة." />;
  return <section dir="rtl">
    <Breadcrumbs items={[{ label: "المواد الدراسية", href: "/subjects" }, { label: "الابتكار وإدارة المشاريع", href: `/subjects/${subjectId}` },
      { label: "المادة الامتحانية", href: `/subjects/${subjectId}/exam-material` }, { label: innovationFinalExam.title }]} />
    <h1 className="page-heading">{innovationFinalExam.title}</h1>
    <p className="page-subheading">{innovationFinalExam.subtitle}</p>
    <SubjectTabs tabs={subjectTabs(subjectId)} activeKey="exam-material" />
    <ExamMaterialSections subjectId={subjectId} active="final" />
    <InnovationFinalExam />
  </section>;
}
