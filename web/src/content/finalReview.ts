import { SUBJECT_STUDY_IDS } from "@/components/content/studyModules";

/** Tab title for the interactive final-review workspace («النهائي»). */
export const FINAL_REVIEW_TAB_TITLE = "النهائي";

export interface FinalReviewDef {
  subjectTitle: string;
  /** Ids understood by public/final-review.html (?s=cy,rm,lg,in,oc). The legal course also carries organizational culture. */
  sections: readonly string[];
}

const finalReviewBySubject: Record<string, FinalReviewDef> = {
  [SUBJECT_STUDY_IDS.cybersecurity]: { subjectTitle: "حوكمة الأمن السيبراني", sections: ["cy"] },
  [SUBJECT_STUDY_IDS.risk]: { subjectTitle: "إدارة المخاطر واتخاذ القرار", sections: ["rm"] },
  [SUBJECT_STUDY_IDS.legal]: { subjectTitle: "الثقافة القانونية والتنظيمية", sections: ["lg", "oc"] },
  [SUBJECT_STUDY_IDS.innovation]: { subjectTitle: "الابتكار وإدارة المشاريع", sections: ["in"] },
};

/** Subjects without reviewed final material (for example AI and data analysis) have no tab. */
export function finalReviewForSubject(subjectId: string): FinalReviewDef | null {
  const def = finalReviewBySubject[subjectId];
  return def ? { ...def, sections: [...def.sections] } : null;
}

export function finalReviewSrc(sections: readonly string[]): string {
  return `/final-review.html?embed=1&s=${sections.join(",")}`;
}
