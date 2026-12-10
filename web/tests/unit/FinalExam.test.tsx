import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { FinalExam } from "@/components/exam-material/FinalExam";
import { InnovationFinalSummary } from "@/components/content/InnovationFinalSummary";
import { ExamMaterialSections } from "@/components/exam-material/ExamMaterialSections";
import { subjectTabs } from "@/components/content/subjectTabs.config";
import { SUBJECT_STUDY_IDS } from "@/components/content/studyModules";
import { finalExamForSubject, finalExamTotal } from "@/content/finalExams";
import { innovationFinalSummary } from "@/content/innovationFinalSummary";

describe("final exam papers and the innovation summary", () => {
  it("adds the summary tab only to the innovation course, right after the final exam tab", () => {
    const keys = subjectTabs(SUBJECT_STUDY_IDS.innovation).map(tab => tab.key);
    expect(keys).toEqual(["lectures", "pdf", "final-exam", "final-exam-summary", "final-review", "summaries", "mind-maps", "assessments", "exam-material", "assignments", "references", "resources", "updates"]);
    expect(subjectTabs(SUBJECT_STUDY_IDS.innovation).find(tab => tab.key === "final-exam-summary")).toMatchObject({ label: "ملخص الامتحان النهائي/ استاذ مبارك النعيمي", href: `/subjects/${SUBJECT_STUDY_IDS.innovation}/final-exam-summary` });
    for (const id of [SUBJECT_STUDY_IDS.ai, SUBJECT_STUDY_IDS.legal, SUBJECT_STUDY_IDS.risk, "other"]) expect(subjectTabs(id).some(tab => tab.key === "final-exam-summary")).toBe(false);
  });
  it("puts the final exam tab right after PDF for every subject", () => {
    for (const id of Object.values(SUBJECT_STUDY_IDS)) {
      const keys = subjectTabs(id).map(tab => tab.key);
      expect(keys.slice(0, 3)).toEqual(["lectures", "pdf", "final-exam"]);
      expect(subjectTabs(id).find(tab => tab.key === "final-exam")).toMatchObject({ label: "الامتحان النهائي", href: `/subjects/${id}/final-exam` });
    }
  });
  it("keeps the weekly tests section for the cybersecurity course only", () => {
    const { container, rerender } = render(<ExamMaterialSections subjectId={SUBJECT_STUDY_IDS.cybersecurity} active="groups" />);
    expect(screen.getByRole("link", { name: /اختبارات د. ضياء الأسبوعية/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "الامتحان النهائي" })).toBeNull();
    rerender(<ExamMaterialSections subjectId={SUBJECT_STUDY_IDS.innovation} active="groups" />);
    expect(container.querySelector("nav")).toBeNull();
  });
  it("carries every lecture of the summary with traceable pages", () => {
    expect(innovationFinalSummary.lectures.map(lecture => lecture.number)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const lecture of innovationFinalSummary.lectures) {
      expect(lecture.sections.length).toBeGreaterThanOrEqual(4);
      for (const section of lecture.sections) { expect(section.page).toBeGreaterThanOrEqual(2); expect(section.page).toBeLessThanOrEqual(innovationFinalSummary.pdfPages); expect(section.blocks.length).toBeGreaterThan(0); }
    }
    const { container } = render(<InnovationFinalSummary />);
    expect(container.querySelectorAll("details")).toHaveLength(6);
  });
  it("builds every subject on the official paper template: scenario 25, discussion 15, MCQ 10, true/false 10", () => {
    for (const id of Object.values(SUBJECT_STUDY_IDS)) {
      const exam = finalExamForSubject(id);
      expect(exam, id).toBeDefined();
      expect(exam!.models.length).toBeGreaterThanOrEqual(1);
      for (const model of exam!.models) {
        expect([model.q1.points, model.q2.points, model.q3.points, model.q4.points]).toEqual([25, 15, 10, 10]);
        expect(finalExamTotal(model)).toBe(60);
        expect(model.minutes).toBe(60);
        expect(model.q1.options).toHaveLength(2);
        for (const option of model.q1.options) { expect(option.requirements).toHaveLength(5); expect(option.modelAnswer).toHaveLength(5); expect(option.scenario.length).toBeGreaterThan(60); }
        expect(model.q2.choose).toBe(3);
        expect(model.q2.items).toHaveLength(5);
        for (const item of model.q2.items) expect(item.modelAnswer.length).toBeGreaterThan(0);
        expect(model.q3.items).toHaveLength(10);
        for (const item of model.q3.items) { expect(item.options).toHaveLength(4); expect(new Set(item.options).size).toBe(4); expect(item.correctIndex).toBeGreaterThanOrEqual(0); expect(item.correctIndex).toBeLessThan(4); expect(item.rationale.length).toBeGreaterThan(0); }
        expect(new Set(model.q3.items.map(item => item.correctIndex)).size).toBeGreaterThanOrEqual(3);
        expect(model.q4.items).toHaveLength(10);
        expect(model.q4.items.some(item => item.answer) && model.q4.items.some(item => !item.answer)).toBe(true);
      }
    }
    expect(finalExamForSubject("other")).toBeUndefined();
  });
  it("renders the official header, fields, note and closing line", () => {
    const exam = finalExamForSubject(SUBJECT_STUDY_IDS.risk)!;
    render(<FinalExam exam={exam} />);
    expect(screen.getByText("الأمانة العامة لمجلس الوزراء")).toBeInTheDocument();
    expect(screen.getByText("دائرة المعهد العالي لإعداد وتأهيل القادة")).toBeInTheDocument();
    expect(screen.getByText(/الدبلوم العالي المهني في القيادة الرقمية/)).toBeInTheDocument();
    expect(screen.getByText("امتحان مادة إدارة المخاطر")).toBeInTheDocument();
    expect(screen.getByText("وقت الامتحان: ساعة واحدة")).toBeInTheDocument();
    expect(screen.getByLabelText("بيانات الطالب")).toHaveTextContent(/اسم الطالب.*الشعبة.*التوقيع/u);
    expect(screen.getByText("مع تمنياتي لكم بالنجاح والتوفيق")).toBeInTheDocument();
    expect(screen.getAllByText("عرض الإجابة النموذجية")).toHaveLength(7);
  });
  it("grades the objective sections", () => {
    const exam = finalExamForSubject(SUBJECT_STUDY_IDS.legal)!;
    render(<FinalExam exam={exam} />);
    const first = exam.models[0]!.q3.items[0]!;
    fireEvent.click(screen.getAllByRole("radio", { name: new RegExp(first.options[first.correctIndex]!.slice(0, 12), "u") })[0]!);
    fireEvent.click(screen.getByRole("button", { name: /تصحيح/ }));
    expect(within(screen.getByRole("status")).getByText(/من ٢٠/)).toBeInTheDocument();
    expect(within(screen.getByRole("status")).getByText(/درجتك في الأسئلة الموضوعية: [١-٩]/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "إعادة المحاولة" }));
    expect(screen.queryByRole("status")).toBeNull();
  });
  it("never publishes personal details", () => {
    const all = JSON.stringify([innovationFinalSummary, ...Object.values(SUBJECT_STUDY_IDS).map(finalExamForSubject)]);
    expect(all).not.toMatch(/@|https?:\/\//u);
    expect(all).not.toMatch(/حسين ياسين|ياسين حسن|شعبة \(/u);
  });
});
