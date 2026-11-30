import Link from "next/link";
import { WEEKLY_CYBER_SUBJECT_ID } from "@digital-leadership/shared";
import { finalExamForSubject } from "@/content/finalExams";
import styles from "./weeklyExams.module.css";

export function ExamMaterialSections({ subjectId, active }: { subjectId: string; active: "groups" | "weekly" | "final" }) {
  const root = `/subjects/${subjectId}/exam-material`;
  const hasFinal = Boolean(finalExamForSubject(subjectId)), hasWeekly = subjectId === WEEKLY_CYBER_SUBJECT_ID;
  if (!hasFinal && !hasWeekly) return null;
  return <nav className={styles.sections} aria-label="أقسام المادة الامتحانية">
    <Link href={root} aria-current={active === "groups" ? "page" : undefined}>مجموعات المحاضرات</Link>
    {hasWeekly ? <Link href={`${root}/weekly-tests`} aria-current={active === "weekly" ? "page" : undefined}>اختبارات د. ضياء الأسبوعية</Link> : null}
    {hasFinal ? <Link href={`${root}/final-exam`} aria-current={active === "final" ? "page" : undefined}>الامتحان النهائي</Link> : null}
  </nav>;
}
