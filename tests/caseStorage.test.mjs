import test from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_CASE_ID,
  caseStorageKey,
  getStoredCaseId,
  readCaseStoredArray,
  safeSetItem,
} from "../src/caseStorage.js";

function installStorage(seed = {}, options = {}) {
  const data = new Map(Object.entries(seed));
  globalThis.localStorage = {
    getItem(key) {
      if (options.failGet) throw new Error("storage read blocked");
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      if (options.failSet) throw new Error("storage write blocked");
      data.set(key, String(value));
    },
    removeItem(key) { data.delete(key); },
  };
  return data;
}

test("case A and case B remain isolated when reading and writing", () => {
  const data = installStorage();
  const key = "timeline";
  const a = [{ id: 1, title: "A-only" }];
  const b = [{ id: 2, title: "B-only" }];
  globalThis.localStorage.setItem(caseStorageKey(key, "A"), JSON.stringify(a));
  globalThis.localStorage.setItem(caseStorageKey(key, "B"), JSON.stringify(b));
  assert.deepEqual(readCaseStoredArray(key, "A", []), a);
  assert.deepEqual(readCaseStoredArray(key, "B", []), b);
  globalThis.localStorage.setItem(caseStorageKey(key, "B"), JSON.stringify([{ id: 3, title: "B-updated" }]));
  assert.deepEqual(JSON.parse(data.get(caseStorageKey(key, "A"))), a);
  assert.deepEqual(readCaseStoredArray(key, "A", []), a);
});

test("switching back to a case and reloading reads that case's saved collection", () => {
  installStorage();
  const key = "documents";
  const savedA = [{ id: 10, title: "Persisted A" }];
  globalThis.localStorage.setItem(caseStorageKey(key, "A"), JSON.stringify(savedA));
  assert.deepEqual(readCaseStoredArray(key, "B", []), []);
  // A new read simulates returning to A after a case switch or page reload.
  assert.deepEqual(readCaseStoredArray(key, "A", []), savedA);
});

test("legacy unscoped data migrates only to the synthetic demo case", () => {
  const legacy = [{ id: 7, title: "legacy demo" }];
  const data = installStorage({ timeline: JSON.stringify(legacy) });
  assert.deepEqual(readCaseStoredArray("timeline", DEMO_CASE_ID, []), legacy);
  assert.equal(data.get(caseStorageKey("timeline", DEMO_CASE_ID)), JSON.stringify(legacy));
  assert.deepEqual(readCaseStoredArray("timeline", "REAL-CASE-123", []), []);
  assert.equal(data.has(caseStorageKey("timeline", "REAL-CASE-123")), false);
});

test("malformed JSON and non-array values return the supplied fallback", () => {
  installStorage({
    [caseStorageKey("bad-json", "A")]: "{not json",
    [caseStorageKey("not-array", "A")]: JSON.stringify({ title: "not an array" }),
  });
  const fallback = [{ id: 99, title: "fallback" }];
  assert.deepEqual(readCaseStoredArray("bad-json", "A", fallback), fallback);
  assert.deepEqual(readCaseStoredArray("not-array", "A", fallback), fallback);
});

test("storage read failures fail safely without crashing", () => {
  installStorage({}, { failGet: true });
  assert.deepEqual(readCaseStoredArray("timeline", "A", []), []);
  assert.equal(getStoredCaseId(), DEMO_CASE_ID);
});

test("storage write failures are reported and do not throw", () => {
  installStorage({}, { failSet: true });
  assert.equal(safeSetItem("timeline", "[]"), false);
});
