export const DEMO_CASE_ID = "FAMSIDE-DEMO-CASE-0001";

export function caseStorageKey(key, caseId) {
  return `${key}:case:${encodeURIComponent(caseId)}`;
}

export function safeSetItem(key, value) {
  try {
    globalThis.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function readStoredArray(raw, fallback) {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function getStoredCaseId(initialCaseId = DEMO_CASE_ID) {
  try {
    const raw = globalThis.localStorage.getItem("famside-demo-case");
    if (!raw) return initialCaseId;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && typeof parsed.caseId === "string" && parsed.caseId.trim()) {
      return parsed.caseId;
    }
  } catch {
    // A malformed or unavailable workspace record falls back to the synthetic demo case.
  }
  return initialCaseId;
}

export function readCaseStoredArray(key, caseId, fallback, initialCaseId = DEMO_CASE_ID) {
  try {
    const scoped = globalThis.localStorage.getItem(caseStorageKey(key, caseId));
    if (scoped !== null) return readStoredArray(scoped, fallback);
    // Legacy data can only be migrated into the original synthetic demo case.
    if (caseId === initialCaseId) {
      const legacy = globalThis.localStorage.getItem(key);
      if (legacy !== null) {
        const parsed = readStoredArray(legacy, fallback);
        safeSetItem(caseStorageKey(key, caseId), JSON.stringify(parsed));
        return parsed;
      }
    }
  } catch {
    return fallback;
  }
  return fallback;
}
