import Link from "next/link";
import { WEEKLY_CYBER_SUBJECT_ID } from "@digital-leadership/shared";
import { SUBJECT_STUDY_IDS } from "@/components/content/studyModules";
import styles from "./weeklyExams.module.css";

export function ExamMaterialSections({ subjectId, active }: { subjectId: string; active: "groups" | "weekly" | "final" }) {
  const root = `/subjects/${subjectId}/exam-material`;
  if (subjectId === SUBJECT_STUDY_IDS.innovation) return <nav className={styles.sections} aria-label="أقسام المادة الامتحانية">
    <Link href={root} aria-current={active === "groups" ? "page" : undefined}>مجموعات المحاضرات</Link>
    <Link href={`${root}/final-exam`} aria-current={active === "final" ? "page" : undefined}>الامتحان النهائي</Link>
  </nav>;
  if (subjectId !== WEEKLY_CYBER_SUBJECT_ID) return null;
  return <nav className={styles.sections} aria-label="أقسام المادة الامتحانية">
    <Link href={root} aria-current={active === "groups" ? "page" : undefined}>مجموعات المحاضرات</Link>
    <Link href={`${root}/weekly-tests`} aria-current={active === "weekly" ? "page" : undefined}>اختبارات د. ضياء الأسبوعية</Link>
  </nav>;
}
