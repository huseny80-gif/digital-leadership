import { describe, expect, it } from "vitest";
import { subjectTabs } from "@/components/content/subjectTabs.config";
import { SUBJECT_STUDY_IDS } from "@/components/content/studyModules";
import { finalReviewForSubject, finalReviewSrc } from "@/content/finalReview";

describe("«النهائي» final-review tab", () => {
  it("sits among the final-exam tabs for the four reviewed subjects", () => {
    for (const id of [SUBJECT_STUDY_IDS.cybersecurity, SUBJECT_STUDY_IDS.risk, SUBJECT_STUDY_IDS.legal, SUBJECT_STUDY_IDS.innovation]) {
      const tabs = subjectTabs(id);
      const at = tabs.findIndex(tab => tab.key === "final-review");
      expect(at).toBeGreaterThan(tabs.findIndex(tab => tab.key === "final-exam"));
      expect(tabs[at + 1].key).toBe("summaries");
      expect(tabs[at]).toMatchObject({ label: "النهائي", href: `/subjects/${id}/final-review` });
    }
  });

  it("is hidden for the AI subject and unknown subjects", () => {
    for (const id of [SUBJECT_STUDY_IDS.ai, "other"]) {
      expect(subjectTabs(id).some(tab => tab.key === "final-review")).toBe(false);
      expect(finalReviewForSubject(id)).toBeNull();
    }
  });

  it("maps each subject to its own sections; the legal course also carries organizational culture", () => {
    expect(finalReviewForSubject(SUBJECT_STUDY_IDS.cybersecurity)?.sections).toEqual(["cy"]);
    expect(finalReviewForSubject(SUBJECT_STUDY_IDS.risk)?.sections).toEqual(["rm"]);
    expect(finalReviewForSubject(SUBJECT_STUDY_IDS.innovation)?.sections).toEqual(["in"]);
    expect(finalReviewForSubject(SUBJECT_STUDY_IDS.legal)?.sections).toEqual(["lg", "oc"]);
    expect(finalReviewSrc(["lg", "oc"])).toBe("/final-review.html?embed=1&s=lg,oc");
  });
});
