import { test, expect } from "@playwright/test";

const DEMO = {
  caseId: "FAMSIDE-DEMO-CASE-0001", label: "Family Case — Demo", jurisdiction: "Washington",
  county: "Example County (fictional)", status: "Active", openedDate: "2025-04-01", reviewDate: "",
  summary: "Synthetic browser test workspace", sourceNote: "Synthetic test data only",
};
const caseMeta = (caseId, label) => ({ ...DEMO, caseId, label });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(({ a, b }) => {
    localStorage.clear();
    localStorage.setItem("famside-demo-case", JSON.stringify(b));
    localStorage.setItem(`famside-demo-timeline:case:${encodeURIComponent(a.caseId)}`, JSON.stringify([
      { id: 9101, date: "2026-01-01", title: "CASE A PRIVATE MARKER", detail: "A only", category: "Other", status: "Unknown", source: "Synthetic test source" },
    ]));
    localStorage.setItem(`famside-demo-timeline:case:${encodeURIComponent(b.caseId)}`, JSON.stringify([]));
    localStorage.setItem("famside-demo-case-a", JSON.stringify(a));
    localStorage.setItem("famside-demo-case-b", JSON.stringify(b));
  }, { a: caseMeta("TEST-CASE-A", "Synthetic Case A"), b: caseMeta("TEST-CASE-B", "Synthetic Case B") });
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
  await page.getByRole("textbox", { name: "Source label" }).fill("Synthetic B source");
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


test("new non-demo case starts without demo documents, discrepancies, participants, or relationships", async ({ page }) => {
  await page.evaluate(() => {
    const current = JSON.parse(localStorage.getItem("famside-demo-case") || "{}");
    localStorage.setItem("famside-demo-case", JSON.stringify({ ...current, caseId: "TEST-EMPTY-ALL-COLLECTIONS", label: "Synthetic Empty Case" }));
  });
  await page.reload();

  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("button", { name: "Documents" }).click();
  await expect(page.getByText("Synthetic screening decision")).toHaveCount(0);
  await expect(page.getByText("Synthetic hearing notice")).toHaveCount(0);
  await expect(page.getByText("0 entries", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "People", exact: true }).click();
  await expect(page.getByText("DEMO CHILD A")).toHaveCount(0);
  await expect(page.getByText("DEMO CAREGIVER B")).toHaveCount(0);
  await expect(page.getByText("No participants added")).toBeVisible();
  await expect(page.getByText("No relationships recorded")).toBeVisible();

  await page.getByRole("button", { name: "Discrepancy register", exact: true }).click();
  await expect(page.getByText("Does the available record establish that notice was sent?")).toHaveCount(0);
  await expect(page.getByText("No discrepancy items yet")).toBeVisible();
});

test("malformed case-scoped storage falls back safely without exposing demo timeline fixtures", async ({ page }) => {
  await page.evaluate(() => {
    const current = JSON.parse(localStorage.getItem("famside-demo-case") || "{}");
    const caseId = "TEST-MALFORMED-STORAGE";
    localStorage.setItem("famside-demo-case", JSON.stringify({ ...current, caseId, label: "Synthetic Malformed Case" }));
    localStorage.setItem(`famside-demo-timeline:case:${encodeURIComponent(caseId)}`, "{not valid json");
  });
  await page.reload();
  await openTimeline(page);

  await expect(page.getByText("Screening decision recorded")).toHaveCount(0);
  await expect(page.getByText("Hearing date noted")).toHaveCount(0);
  await expect(page.getByText("CASE A PRIVATE MARKER")).toHaveCount(0);
  await expect(page.getByText("0 entries", { exact: true })).toBeVisible();
});


test("case switcher creates a separate workspace and switches back without mixing timeline fixtures", async ({ page }) => {
  const answers = ["Synthetic Case C", "Washington", "Example County"];
  page.on("dialog", async (dialog) => {
    await dialog.accept(answers.shift() ?? "");
  });

  await page.getByRole("button", { name: "Create new family case" }).click();
  await expect(page.getByRole("combobox", { name: "Switch family case" })).toHaveValue(/FAMSIDE-CASE-/);
  await expect(page.getByText("Screening decision recorded")).toHaveCount(0);

  const selector = page.getByRole("combobox", { name: "Switch family case" });
  await expect(selector.locator("option")).toHaveText([
    "Synthetic Case B",
    "Synthetic Case C"
  ]);

  await selector.selectOption({ label: "Synthetic Case B" });
  await openTimeline(page);
  await expect(page.getByText("Screening decision recorded")).toHaveCount(0);

  await selector.selectOption({ label: "Synthetic Case C" });
  await openTimeline(page);
  await expect(page.getByText("Screening decision recorded")).toHaveCount(0);
});


test("intake screen records an existing agency reference without presenting it as an official submission", async ({ page }) => {
  await page.getByRole("button", { name: "Intake & screening records", exact: true }).click();
  await expect(page.getByText(/does not submit reports, create official DCYF intakes/i)).toBeVisible();
  await page.getByRole("button", { name: "Record existing intake" }).click();
  await page.getByLabel("Agency reference / neutral label *").fill("TEST-INTAKE-REFERENCE-01");
  await page.getByLabel("What source supports this entry? *").fill("Synthetic test letter, page 1");
  await page.getByLabel("Link an inventory document (optional)").selectOption({ label: "Synthetic screening decision · Agency record · Apr 6, 2026" });
  await page.getByLabel("Report received date/time (if documented)").fill("2026-01-05T09:00");
  await page.getByLabel("Intake entered date/time (if documented)").fill("2026-01-06T10:00");
  await page.getByLabel("Screening decision date/time (if documented)").fill("2026-01-07T11:00");
  await page.getByRole("button", { name: "Save reference" }).click();
  await expect(page.getByText("TEST-INTAKE-REFERENCE-01")).toBeVisible();
  await expect(page.getByText("Linked inventory document: Synthetic screening decision")).toBeVisible();
  await expect(page.getByText("2026-01-05T09:00")).toBeVisible();
  await expect(page.getByText("2026-01-06T10:00")).toBeVisible();
  await expect(page.getByText("2026-01-07T11:00")).toBeVisible();
  await expect(page.getByText(/this is not an official agency record/i)).toBeVisible();
  await page.getByRole("button", { name: "Add decision date to timeline" }).click();
  await expect(page.getByRole("heading", { name: "Screening decision date recorded: TEST-INTAKE-REFERENCE-01" })).toBeVisible();
  await expect(page.getByText("Intake / screening", { exact: true })).toBeVisible();
  const addedTimelineEntry = page.locator(".timeline-item").filter({ hasText: "Screening decision date recorded: TEST-INTAKE-REFERENCE-01" });
  await expect(addedTimelineEntry.getByText("Unknown", { exact: true })).toBeVisible();
  await expect(page.getByText(/does not independently verify the date or underlying event/i)).toBeVisible();
});

test("intake references remain isolated to the active family case across switching and reload", async ({ page }) => {
  await page.getByRole("button", { name: "Intake & screening records", exact: true }).click();
  await page.getByRole("button", { name: "Record existing intake" }).click();
  await page.getByLabel("Agency reference / neutral label *").fill("CASE-B-INTAKE-PRIVATE-MARKER");
  await page.getByLabel("What source supports this entry? *").fill("Synthetic source for Case B");
  await page.getByRole("button", { name: "Save reference" }).click();
  await expect(page.getByText("CASE-B-INTAKE-PRIVATE-MARKER")).toBeVisible();

  await switchCaseThroughPersistedWorkspace(page, "A");
  await page.getByRole("button", { name: "Intake & screening records", exact: true }).click();
  await expect(page.getByText("CASE-B-INTAKE-PRIVATE-MARKER")).toHaveCount(0);
  await expect(page.getByText("No intake references recorded")).toBeVisible();

  await switchCaseThroughPersistedWorkspace(page, "B");
  await page.getByRole("button", { name: "Intake & screening records", exact: true }).click();
  await expect(page.getByText("CASE-B-INTAKE-PRIVATE-MARKER")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Intake & screening records", exact: true }).click();
  await expect(page.getByText("CASE-B-INTAKE-PRIVATE-MARKER")).toBeVisible();
});
