import { SUBJECT_STUDY_IDS } from "@/components/content/studyModules";
import ai from "./finalExams/ai-data.json";
import cybersecurity from "./finalExams/cybersecurity-governance.json";
import innovation from "./finalExams/innovation-project-management.json";
import legal from "./finalExams/legal-regulatory.json";
import risk from "./finalExams/risk-management.json";

export interface ScenarioBranch { label: string; title: string; scenario: string; requirements: string[]; modelAnswer: string[] }
export interface ShortItem { label: string; prompt: string; modelAnswer: string[] }
export interface McqItem { prompt: string; options: string[]; correctIndex: number; rationale: string }
export interface TrueFalseItem { statement: string; answer: boolean; rationale: string }
export interface FinalExamModel {
  id: string; title: string; minutes: number;
  q1: { points: number; instruction: string; options: ScenarioBranch[] };
  q2: { points: number; instruction: string; choose: number; items: ShortItem[] };
  q3: { points: number; instruction: string; items: McqItem[] };
  q4: { points: number; instruction: string; items: TrueFalseItem[] };
}
export interface SubjectFinalExam { subjectTitle: string; models: FinalExamModel[] }

/** One paper per subject, all built on the same official paper template (scenario 25, short answers 15, MCQ 10, true/false 10). */
const bySubject: Record<string, SubjectFinalExam> = {
  [SUBJECT_STUDY_IDS.ai]: ai as SubjectFinalExam,
  [SUBJECT_STUDY_IDS.legal]: legal as SubjectFinalExam,
  [SUBJECT_STUDY_IDS.cybersecurity]: cybersecurity as SubjectFinalExam,
  [SUBJECT_STUDY_IDS.innovation]: innovation as SubjectFinalExam,
  [SUBJECT_STUDY_IDS.risk]: risk as SubjectFinalExam,
};

export const finalExamForSubject = (subjectId: string): SubjectFinalExam | undefined => bySubject[subjectId];
export const finalExamTotal = (model: FinalExamModel) => model.q1.points + model.q2.points + model.q3.points + model.q4.points;
