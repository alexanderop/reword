import { test, expect } from "@playwright/test";
test("local writing, checking, drills and profiles", async ({
  page,
  context,
}) => {
  const url = process.env.REWORD_URL || "http://localhost:4391/";
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  page.on("pageerror", (e) => {
    throw e;
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await page.goto(url);
  await button("Create or switch profile").click();
  await page.getByLabel("Profile name").fill("Sam");
  await button("Create profile").click();
  await button("Try sample").click();
  await button("Check writing").click();
  await expect(page.getByText("2 suggestions")).toBeVisible({ timeout: 30000 });
  await page.getByText("Skip", { exact: true }).first().click();
  await button("Undo").click();
  await button("Practice corrections").click();
  const field = page.getByLabel("Your answer");
  for (const word of ["recieved", ...Array(5).fill("received")]) {
    await field.fill(word);
    await field.press("Enter");
    if (word === "recieved")
      await expect(page.getByText(/Try again/)).toBeVisible();
  }
  await button("Next pattern").click();
  for (const word of ["work", "drink", "open", "work", "cost"]) {
    await field.fill(word);
    await field.press("Enter");
  }
  await button("View profile").click();
  await expect(page.getByText(/2 drills completed/)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText(/Saved in this browser/)).toBeVisible();
  await page.reload();
  await button("Profile").click();
  await expect(page.getByText(/2 drills completed/)).toBeVisible();
  await button("Switch profile").click();
  await button("G Guest").click();
  await expect(page.getByLabel("Your writing")).toHaveValue("");
  await page
    .getByLabel("Your writing")
    .fill("She definately needs a different example.");
  await button("Check writing").click();
  await expect(page.locator("ins")).toHaveText("definitely");
  await button("Apply & save for later").click();
  await expect(page.getByLabel("Your writing")).toHaveValue(
    "She definitely needs a different example.",
  );
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await expect(page.getByText(/Saved in this browser/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Your writing")).toHaveValue(
    "She definitely needs a different example.",
  );
  await button("Check writing").click();
  await expect(page.getByText("No issues flagged")).toBeVisible();
});

test("personal vocabulary survives reload and stays local to a profile", async ({
  page,
}) => {
  test.setTimeout(90000);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const text = "I use Sketchcast. I like Sketchcast. I recieved it.";
  await page.goto(process.env.REWORD_URL || "http://localhost:4391/");
  await page.getByLabel("Your writing").fill(text);
  await click("Check writing");
  await expect(page.getByText("3 suggestions")).toBeVisible({ timeout: 30000 });
  await page.getByRole("button", { name: "Add to vocabulary" }).first().click();
  await expect(page.locator("del")).toHaveText("recieved");
  await expect(page.getByText(/Saved in this browser/)).toBeVisible();
  await page.reload();
  await click("Check writing");
  await expect(page.locator("del")).toHaveText("recieved");
  await click("Create or switch profile");
  await page.getByLabel("Profile name").fill("Casey");
  await click("Create profile");
  await page.getByLabel("Your writing").fill(text);
  await click("Check writing");
  await expect(page.getByText("3 suggestions")).toBeVisible();
  await click("Switch profile");
  await click("G Guest");
  await click("Profile");
  await click("My vocabulary");
  await page.getByLabel("Vocabulary word").fill("SKETCHCAST");
  await click("Add word");
  await expect(page.getByText(/already in your vocabulary/)).toBeVisible();
  await page.getByLabel("Vocabulary word").fill("YabLab");
  await click("Add word");
  await expect(page.getByText("Saved words (2)")).toBeVisible();
  await click("Remove Sketchcast");
  await click("Write");
  await click("Check writing");
  await expect(page.getByText("3 suggestions")).toBeVisible();
});

test("word choice is optional and independent of spelling corrections", async ({
  page,
}) => {
  test.setTimeout(90000);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto(process.env.REWORD_URL || "http://localhost:4391/");
  const text = "It was a very good idea. I recieved the message.";
  await page.getByLabel("Your writing").fill(text);
  await click("Check writing");
  await expect(page.getByText("Word choice")).toBeVisible({ timeout: 30000 });
  await expect(page.locator("del")).toHaveText("recieved");
  await click("Save for practice");
  await click("Back to draft");
  await expect(page.getByLabel("Your writing")).toHaveValue(text);
  await expect(page.getByText(/Saved in this browser/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /excellent.*Vocabulary/i }).click();
  await page.getByLabel("Your answer").fill("excellent");
  await click("Check answer");
  await expect(page.getByText("It was an ___ idea")).toBeVisible();
  await click("Write");
  await click("Check writing");
  await click("Use “excellent”");
  await click("Apply & save for later");
  await expect(page.getByLabel("Your writing")).toHaveValue(
    "It was an excellent idea. I received the message.",
  );
});

test("adaptive hints, personal tricks and unassisted recall", async ({
  page,
}) => {
  test.setTimeout(90000);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const openBook = async () => {
    await click("Profile");
    await click("Memory Book");
    await page.getByLabel("Search spelling lessons").fill("received");
    await page.getByRole("button", { name: /^received/i }).click();
  };
  const answer = async (word: string) => {
    const field = page.getByLabel("Your answer");
    await field.fill(word);
    await field.press("Enter");
  };
  await page.goto(process.env.REWORD_URL || "http://localhost:4391/");
  await openBook();
  await page.getByLabel("My memory trick").fill("C gets E first.");
  await click("Save trick");
  await expect(page.getByText("Memory trick saved.")).toBeVisible();
  await expect(page.getByText(/Saved in this browser/)).toBeVisible();
  await page.reload();
  await click("Start drills");
  for (const hint of [
    "Spot the difference",
    "Look for a pattern",
    "C gets E first.",
    "Look, say, cover, write",
    "Fill the gap",
  ]) {
    await answer("recieved");
    await expect(page.getByText(hint, { exact: true })).toBeVisible();
    await expect(page.getByText("0/5")).toBeVisible();
  }
  await click("ie");
  await expect(page.getByText("Try the other spelling.")).toBeVisible();
  await click("ei");
  await expect(page.getByText("0/5")).toBeVisible();
  await expect(page.getByText("Fill the gap")).toHaveCount(0);
  await answer("received");
  await expect(page.getByText("1/5")).toBeVisible();
  await answer("recieved");
  await expect(page.getByText("Spot the difference")).toBeVisible();
  await click("Cover and try");
  await expect(page.getByText("Spot the difference")).toHaveCount(0);
  for (let i = 0; i < 4; i++) await answer("received");
  await expect(page.getByText("Nicely done!")).toBeVisible();
  await click("Create or switch profile");
  await page.getByLabel("Profile name").fill("New learner");
  await click("Create profile");
  await openBook();
  await expect(page.getByLabel("My memory trick")).toHaveValue("");
});
