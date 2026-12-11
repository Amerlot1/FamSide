import { test, expect } from "@playwright/test";

const DEMO = {
  caseId: "FAMSIDE-DEMO-CASE-0001", label: "Family Case — Demo", jurisdiction: "Washington",
  county: "Example County (fictional)", status: "Active", openedDate: "2025-04-01", reviewDate: "",
  summary: "Synthetic browser test workspace", sourceNote: "Synthetic test data only",
};
const caseMeta = (caseId, label) => ({ ...DEMO, caseId, label });
const scopedKey = (key, id) => `${key}:case:${encodeURIComponent(id)}`;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(({ demo, a, b }) => {
    localStorage.clear();
    localStorage.setItem("famside-demo-case", JSON.stringify(b));
    localStorage.setItem(`famside-demo-timeline:case:${encodeURIComponent(a.caseId)}`, JSON.stringify([
      { id: 9101, date: "2026-01-01", title: "CASE A PRIVATE MARKER", detail: "A only", category: "Other", status: "Unknown", source: "Synthetic test source" },
    ]));
    localStorage.setItem(`famside-demo-timeline:case:${encodeURIComponent(b.caseId)}`, JSON.stringify([]));
    localStorage.setItem("famside-demo-case-a", JSON.stringify(a));
    localStorage.setItem("famside-demo-case-b", JSON.stringify(b));
  }, { demo: DEMO, a: caseMeta("TEST-CASE-A", "Synthetic Case A"), b: caseMeta("TEST-CASE-B", "Synthetic Case B") });
  await page.reload();
});

async function openTimeline(page) {
  await page.getByRole("button", { name: "Timeline", exact: true }).click();
}

async function switchCaseThroughPersistedWorkspace(page, which) {
  await page.evaluate((key) => {
    const next = JSON.parse(localStorage.getItem(key));
    localStorage.setItem("famside-demo-case", JSON.stringify(next));
  }, which === "A" ? "famside-demo-case-a" : "famside-demo-case-b");
  await page.reload();
}

test("active case hides another case's timeline records and preserves each case after switching/reload", async ({ page }) => {
  await openTimeline(page);
  await expect(page.getByText("CASE A PRIVATE MARKER")).toHaveCount(0);
  await expect(page.getByText("0 entries", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Add entry" }).click();
  await page.getByLabel("Entry title").fill("CASE B PRIVATE MARKER");
  await page.getByLabel("Source / reference label").fill("Synthetic B source");
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText("CASE B PRIVATE MARKER")).toBeVisible();

  await switchCaseThroughPersistedWorkspace(page, "A");
  await openTimeline(page);
  await expect(page.getByText("CASE A PRIVATE MARKER")).toBeVisible();
  await expect(page.getByText("CASE B PRIVATE MARKER")).toHaveCount(0);

  await switchCaseThroughPersistedWorkspace(page, "B");
  await openTimeline(page);
  await expect(page.getByText("CASE B PRIVATE MARKER")).toBeVisible();
  await expect(page.getByText("CASE A PRIVATE MARKER")).toHaveCount(0);
  await page.reload();
  await openTimeline(page);
  await expect(page.getByText("CASE B PRIVATE MARKER")).toBeVisible();
});

test("non-demo case does not inherit synthetic demo timeline fixtures", async ({ page }) => {
  await page.evaluate((key) => {
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), caseId: "TEST-EMPTY-CASE", label: "Synthetic Empty Case" }));
  }, "famside-demo-case");
  await page.reload();
  await openTimeline(page);
  await expect(page.getByText("Screening decision recorded")).toHaveCount(0);
  await expect(page.getByText("Hearing date noted")).toHaveCount(0);
  await expect(page.getByText("0 entries", { exact: true })).toBeVisible();
});
