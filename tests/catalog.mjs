import { preview } from "vite";
import { chromium } from "playwright";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("../../work", { recursive: true });
const offline = process.argv.includes("--offline");
const server = offline
  ? null
  : await preview({ preview: { host: "127.0.0.1", port: 4345, open: false } });
const base = offline
  ? pathToFileURL(resolve("../LIQUID.html")).href
  : server.resolvedUrls.local[0];
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const width of [1440, 390, 820, 320, 1024]) {
    const phone = width < 600;
    const p = await b.newPage({
      viewport: { width, height: 900 },
      offline,
      hasTouch: phone,
      reducedMotion: width === 1440 ? "no-preference" : "reduce",
    });
    p.setDefaultTimeout(4500);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 160));
    });
    await p.goto(base + "#/shop");
    await p.locator(".productLink").first().waitFor();
    const settle = async () => {
      await p.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          [...document.images].map((i) => {
            i.loading = "eager";
            return i.decode();
          }),
        );
      });
      await p.waitForTimeout(width === 1440 ? 910 : 80);
      assert.equal(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        true,
      );
    };
    const shot = async (name, fullPage = false) => {
      if ([1440, 390].includes(width))
        await p.screenshot({
          path: "../../work/" + name + width + ".png",
          fullPage,
        });
    };
    await settle();
    assert.equal(await p.locator(".productCard").count(), 9);
    await shot("shop", true);
    const quick = p.locator(".quickTrigger").first();
    if (width === 1440) {
      await p.locator(".productLink").nth(1).hover();
      await p.waitForTimeout(660);
      await shot("rollover");
    }
    const activate = (t) => (phone ? t.tap() : t.click());
    await activate(quick);
    await p.waitForTimeout(320);
    await shot("quick");
    await activate(
      p
        .locator(".pickTray")
        .first()
        .getByRole("button", { name: /6-pack/ }),
    );
    await p.locator("dialog").getByText("$18.00").first().waitFor();
    await p.locator('dialog [aria-label="Close"]').click();
    await p.locator(".shopTools button").last().click();
    await settle();
    await shot("gear");
    assert.equal(await p.locator(".productCard").count(), 4);
    await activate(quick);
    await activate(
      p
        .locator(".pickTray")
        .first()
        .getByRole("button", { name: "XL", exact: true }),
    );
    await p.locator("dialog").getByText("$56.00").waitFor();
    await p.keyboard.press("Escape");
    await p.getByLabel("Sort prices").selectOption("Low to high");
    await settle();
    assert.deepEqual(await p.locator(".priceSlip").allTextContents(), [
      "$8.00",
      "$26.00",
      "$32.00",
      "$38.00",
    ]);
    await activate(quick);
    await p.locator("dialog").getByText("$64.00").waitFor();
    await p.keyboard.press("Escape");
    await p.locator(".shopTools button").nth(1).click();
    await settle();
    assert.equal(await p.locator(".productCard").count(), 5);
    await quick.focus();
    await p.keyboard.press("Enter");
    await p.keyboard.press("Tab");
    await p.keyboard.press("Escape");
    assert.equal(await quick.getAttribute("aria-expanded"), "false");
    await activate(p.locator(".productLink").first());
    await p.locator(".details").waitFor();
    await p.getByText("6-pack", { exact: true }).click();
    await p.getByRole("button", { name: /Add to bag/ }).click();
    await p.locator("dialog").getByText("$82.00").waitFor();
    assert.equal(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem("liquid.bag")).length,
      ),
      3,
    );
    console.log("Shop OK", width, offline ? "offline" : "dist");
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await b.close();
  await server?.close();
}
