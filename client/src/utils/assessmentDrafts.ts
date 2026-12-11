const legacyDraftPrefix = "clinical-insight:assessment-draft:";

/** Remove drafts written by earlier releases without loading their contents. */
export function purgeLegacyAssessmentDrafts() {
  try {
    const storage = window.localStorage;
    storage.removeItem("clinical-insight-assessment-draft");
    for (let index = storage.length - 1; index >= 0; index--) {
      const key = storage.key(index);
      if (key?.startsWith(legacyDraftPrefix)) storage.removeItem(key);
    }
  } catch {
    // Storage can be disabled by the browser.
  }
}
