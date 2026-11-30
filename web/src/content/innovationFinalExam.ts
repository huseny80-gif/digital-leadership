import data from "./innovationFinalExam.json";

export interface ExamPart { prompt: string; points: number; modelAnswer: string[] }
export interface TrueFalseItem { statement: string; answer: boolean; rationale: string }
export interface McqItem { prompt: string; options: string[]; correctIndex: number; rationale: string }
export type ExamSection =
  | { kind: "scenario"; title: string; points: number; scenarioTitle: string; scenario: string; parts: ExamPart[] }
  | { kind: "explain"; title: string; points: number; items: ExamPart[] }
  | { kind: "truefalse"; title: string; points: number; items: TrueFalseItem[] }
  | { kind: "mcq"; title: string; points: number; items: McqItem[] };
export interface ExamModel { id: string; title: string; minutes: number; sections: ExamSection[] }
export interface FinalExamBank { title: string; subtitle: string; template: { scenario: number; explain: number; truefalse: number; mcq: number; total: number }; models: ExamModel[] }

export const innovationFinalExam = data as FinalExamBank;
