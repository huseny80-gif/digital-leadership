import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { InnovationFinalExam } from "@/components/exam-material/InnovationFinalExam";
import { InnovationFinalSummary } from "@/components/content/InnovationFinalSummary";
import { ExamMaterialSections } from "@/components/exam-material/ExamMaterialSections";
import { subjectTabs } from "@/components/content/subjectTabs.config";
import { SUBJECT_STUDY_IDS } from "@/components/content/studyModules";
import { innovationFinalExam } from "@/content/innovationFinalExam";
import { innovationFinalSummary } from "@/content/innovationFinalSummary";

describe("innovation final exam summary and exam", () => {
  it("adds the summary tab only to the innovation course, after the exam material", () => {
    const keys = subjectTabs(SUBJECT_STUDY_IDS.innovation).map(tab => tab.key);
    expect(keys).toEqual(["lectures", "pdf", "summaries", "mind-maps", "assessments", "exam-material", "final-exam-summary", "assignments", "references", "resources", "updates"]);
    expect(subjectTabs(SUBJECT_STUDY_IDS.innovation).find(tab => tab.key === "final-exam-summary")).toMatchObject({ label: "ملخص الامتحان النهائي/ استاذ مبارك النعيمي", href: `/subjects/${SUBJECT_STUDY_IDS.innovation}/final-exam-summary` });
    for (const id of [SUBJECT_STUDY_IDS.ai, SUBJECT_STUDY_IDS.legal, SUBJECT_STUDY_IDS.risk, "other"]) expect(subjectTabs(id).some(tab => tab.key === "final-exam-summary")).toBe(false);
  });
  it("shows the final exam link in the exam material sections of the innovation course only", () => {
    const { container, rerender } = render(<ExamMaterialSections subjectId={SUBJECT_STUDY_IDS.innovation} active="final" />);
    expect(screen.getByRole("link", { name: "الامتحان النهائي" })).toHaveAttribute("aria-current", "page");
    rerender(<ExamMaterialSections subjectId={SUBJECT_STUDY_IDS.ai} active="groups" />);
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
  it("follows the requested template: scenario 25, explain 15, true/false 10, multiple choice 10", () => {
    expect(innovationFinalExam.template).toEqual({ scenario: 25, explain: 15, truefalse: 10, mcq: 10, total: 60 });
    for (const model of innovationFinalExam.models) {
      expect(model.sections.map(section => section.kind)).toEqual(["scenario", "explain", "truefalse", "mcq"]);
      const [scenario, explain, truefalse, mcq] = model.sections;
      if (scenario!.kind !== "scenario" || explain!.kind !== "explain" || truefalse!.kind !== "truefalse" || mcq!.kind !== "mcq") throw new Error("section kinds");
      expect([scenario.points, explain.points, truefalse.points, mcq.points]).toEqual([25, 15, 10, 10]);
      expect(scenario.parts.reduce((sum, part) => sum + part.points, 0)).toBe(25);
      expect(explain.items.reduce((sum, part) => sum + part.points, 0)).toBe(15);
      expect(truefalse.items).toHaveLength(10);
      expect(truefalse.items.some(item => item.answer) && truefalse.items.some(item => !item.answer)).toBe(true);
      expect(mcq.items).toHaveLength(10);
      for (const item of mcq.items) { expect(item.options).toHaveLength(4); expect(new Set(item.options).size).toBe(4); expect(item.correctIndex).toBeGreaterThanOrEqual(0); expect(item.correctIndex).toBeLessThan(4); }
      for (const part of [...scenario.parts, ...explain.items]) expect(part.modelAnswer.length).toBeGreaterThan(0);
    }
  });
  it("grades the objective sections and reveals the model answers", () => {
    render(<InnovationFinalExam />);
    expect(screen.getAllByText("عرض الإجابة النموذجية").length).toBeGreaterThanOrEqual(8);
    fireEvent.click(screen.getAllByRole("radio", { name: "صح" })[1]!);
    fireEvent.click(screen.getByRole("button", { name: /تصحيح/ }));
    const status = screen.getByRole("status");
    expect(within(status).getByText(/من ٢٠/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "النموذج الثاني" }));
    expect(screen.queryByRole("status")).toBeNull();
  });
  it("never republishes the author's personal details", () => {
    expect(JSON.stringify([innovationFinalSummary, innovationFinalExam])).not.toMatch(/@|https?:\/\//u);
  });
});
