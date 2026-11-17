/**
 * Prints the /cv route to public/cv/Gabriele-Regina-CV.pdf.
 *
 *   npm run build && npm start        # in one terminal
 *   npm run cv:pdf                    # in another
 *
 * Requires Playwright's Chromium (`npm i -D playwright && npx playwright install chromium`).
 * Prefer your own CV? Just overwrite the PDF — the site only needs the file.
 */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const origin = process.env.CV_ORIGIN ?? "http://localhost:3000";
const out = resolve(dirname(fileURLToPath(import.meta.url)), "../public/cv/Gabriele-Regina-CV.pdf");

let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`${origin}/cv`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  mkdirSync(dirname(out), { recursive: true });
  await page.pdf({ path: out, format: "A4", printBackground: true, preferCSSPageSize: true });
  console.log(`CV written to ${out}`);
} finally {
  await browser.close();
}
