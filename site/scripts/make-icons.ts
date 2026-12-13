import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const svg = readFileSync("public/brand/favicon.svg", "utf8");
const sizes: Record<string, number> = { "favicon-16.png": 16, "favicon-32.png": 32, "apple-touch-icon.png": 180, "icon-192.png": 192, "icon-512.png": 512 };

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size] of Object.entries(sizes)) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: `public/brand/${name}`, omitBackground: true });
}
await browser.close();
