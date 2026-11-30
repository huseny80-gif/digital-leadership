import data from "./innovationFinalSummary.json";

export type SummaryBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] };
export interface SummarySection { heading: string; page: number; blocks: SummaryBlock[] }
export interface SummaryLecture { number: number; title: string; pages: string; sections: SummarySection[] }
export interface InnovationFinalSummary { title: string; subtitle: string; pdfPages: number; lectures: SummaryLecture[] }

export const innovationFinalSummary = data as InnovationFinalSummary;
export const INNOVATION_FINAL_SUMMARY_TAB_TITLE = innovationFinalSummary.title;
