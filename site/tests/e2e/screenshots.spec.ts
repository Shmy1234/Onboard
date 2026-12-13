import { test } from "@playwright/test";
import { enterAsGuest } from "./helpers";

const VIEWPORTS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } } as const;

for (const theme of ["light", "dark"] as const) {
  for (const [device, viewport] of Object.entries(VIEWPORTS)) {
    test(`screenshots ${theme} ${device}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto("/");
      await page.screenshot({ path: `docs/screenshots/home-${theme}-${device}.png` });
      await enterAsGuest(page);
      await page.goto("/app/ask-the-repo/ask-sample_repo-02-intent");
      await page.screenshot({ path: `docs/screenshots/answer-${theme}-${device}.png` });
      await page.goto("/app/library");
      await page.screenshot({ path: `docs/screenshots/library-${theme}-${device}.png` });
    });
  }
}
