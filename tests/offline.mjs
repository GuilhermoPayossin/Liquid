import { chromium } from "playwright";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const url = pathToFileURL(resolve("../LIQUID.html")).href;
const b = await chromium.launch({
  channel: "chrome",
  args: ["--disable-webgl"],
});
const page = await b.newPage({ offline: true, reducedMotion: "reduce" });
const fails = [];
page.on("requestfailed", (r) => fails.push(r.url().slice(0, 60)));
page.on("pageerror", (e) => fails.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") fails.push(m.text().slice(0, 100));
});
page.setDefaultTimeout(4000);
try {
  for (const s of ["", "lab", "drinks/acid-lime", "shop", "culture", "box"]) {
    await page.goto(url + "#/" + s);
    if (s.startsWith("drinks"))
      await page.getByText("Rotate 360°", { exact: false }).click();
    await page.waitForTimeout(520);
    const data = await page.evaluate(async () => {
      let failed = 0;
      for (const el of document.images) {
        if (!el.src) continue;
        el.loading = "eager";
        try {
          await el.decode();
        } catch {
          failed++;
        }
      }
      const canvas = document.querySelector(".viewer"),
        render = canvas ? canvas.toDataURL().length : 0;
      return [document.title, failed, render];
    });
    console.log(data);
    assert.equal(data[1], 0);
    if (!s || s === "lab" || s.startsWith("drinks")) assert.ok(data[2] > 50000);
  }
  assert.deepEqual(fails, []);
} finally {
  console.log(fails.slice(0, 5));
  await b.close();
}
