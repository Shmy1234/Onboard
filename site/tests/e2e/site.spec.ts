import { expect, test } from "@playwright/test";
import { enterAsGuest, expectAccessible } from "./helpers";

test("home shows the hero, use cases and one call to action", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every answer cites a file and line");
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open in demo" }).first()).toBeVisible();
  await expectAccessible(page);
});

for (const path of ["/download", "/privacy", "/terms", "/ai", "/sign-in", "/sign-up"]) {
  test(`public page ${path} renders and is accessible`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectAccessible(page);
  });
}

test("sign-up creates an account with a Getting started folder", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill("Test person");
  await page.getByLabel("Email").fill(`e2e-${Date.now()}@example.com`);
  await page.getByLabel("Password").fill("correct horse battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/app");
  await page.goto("/app/library");
  await expect(page.getByRole("link", { name: "Getting started" })).toBeVisible();
  await page.getByRole("link", { name: "Getting started" }).click();
  await expect(page.getByRole("link", { name: /How do I run the tests/ }).first()).toBeVisible();
});

test("guest demo opens a read-only library", async ({ page }) => {
  await enterAsGuest(page);
  await expect(page.getByRole("heading", { name: "Welcome to the demo" })).toBeVisible();
  await expectAccessible(page);
  await page.goto("/app/library");
  await expect(page.getByText("read-only").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "New folder" })).toHaveCount(0);
  await page.getByRole("link", { name: "Getting started" }).click();
  await expect(page.getByRole("link", { name: "Duplicate to my workspace" }).first()).toBeVisible();
  await expectAccessible(page);
});

const FEATURE_PAGES = [
  ["/app/repositories", "Repositories"],
  ["/app/repositories/repo-sample_repo", "sample_repo onboarding brief"],
  ["/app/ask-the-repo", "Ask the repo"],
  ["/app/ask-the-repo/ask-sample_repo-02-intent", "How do I run the tests?"],
  ["/app/evaluation", "Evaluation"],
  ["/app/evaluation/eval-sample_repo-intent", "sample_repo, intent-aware"],
  ["/app/ask", "Ask AI"],
  ["/app/settings", "Settings"],
] as const;

for (const [path, heading] of FEATURE_PAGES) {
  test(`feature page ${path}`, async ({ page }) => {
    await enterAsGuest(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
    if (path.startsWith("/app/ask-the-repo")) {
      await expect(page.locator('a[href="/app/ask"][aria-current="page"]')).toHaveCount(0);
    }
    await expectAccessible(page);
  });
}

test("a citation opens its source excerpt", async ({ page }) => {
  await enterAsGuest(page);
  await page.goto("/app/ask-the-repo/ask-sample_repo-02-intent");
  await page.getByRole("button", { name: /Show source 1/ }).first().click();
  await expect(page.locator(".cite-hit").first()).toBeVisible();
});

test("free-text questions run the in-browser retriever", async ({ page }) => {
  await enterAsGuest(page);
  await page.goto("/app/ask-the-repo");
  await page.getByRole("textbox", { name: "Question" }).fill("How do I run the tests?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("button", { name: /Show source/ }).first()).toBeVisible();
});

test("command palette and ask panel open from the keyboard", async ({ page }) => {
  await enterAsGuest(page);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
  await page.keyboard.type("Evaluation");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/app/evaluation");
  await page.keyboard.press("Control+j");
  await expect(page.getByRole("dialog", { name: "Ask the copilot" })).toBeVisible();
});

test("the guest AI cap shows a friendly message", async ({ page }) => {
  await enterAsGuest(page);
  await page.goto("/app/ask");
  const box = page.getByLabel("Question");
  for (let i = 0; i < 3; i += 1) {
    await box.fill(`How do I run the tests? ${i}`);
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await expect(page.getByRole("region", { name: "Answer" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Answering" })).toHaveCount(0);
  }
  await expect(page.getByText("0 questions left today")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Ask", exact: true })).toBeDisabled();
  const response = await page.request.post("/api/ai", { data: { question: "How do I run the tests?", repository: "sample_repo" } });
  expect(response.status()).toBe(429);
  expect((await response.json()).message).toContain("guest account has used today's shared questions");
});
