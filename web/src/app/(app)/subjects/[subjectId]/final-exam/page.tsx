import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { NotFoundState } from "@/components/ui/States";
import { SubjectTabs } from "@/components/content/SubjectTabs";
import { subjectTabs } from "@/components/content/subjectTabs.config";
import { FinalExam } from "@/components/exam-material/FinalExam";
import { finalExamForSubject } from "@/content/finalExams";

export default async function FinalExamPage({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = await params;
  const exam = finalExamForSubject(subjectId);
  if (!exam) return <NotFoundState message="الامتحان النهائي غير متاح لهذه المادة." />;
  return <section dir="rtl">
    <Breadcrumbs items={[{ label: "المواد الدراسية", href: "/subjects" }, { label: exam.subjectTitle, href: `/subjects/${subjectId}` },
      { label: "الامتحان النهائي" }]} />
    <h1 className="page-heading">الامتحان النهائي: {exam.subjectTitle}</h1>
    <p className="page-subheading">نموذج امتحاني بقالب ورقة الامتحان الرسمية: سيناريو ٢٥ درجة، وشرح ومناقشة ١٥ درجة، واختيار من متعدد ١٠ درجات، وصح/خطأ ١٠ درجات.</p>
    <SubjectTabs tabs={subjectTabs(subjectId)} activeKey="final-exam" />
    <FinalExam exam={exam} />
  </section>;
}
