import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import sharp from "sharp";
import fs from "node:fs";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4194, open: false },
});
const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
  args: ["--enable-unsafe-swiftshader"],
  headless: true,
});
const errors = [];
const base = server.resolvedUrls.local[0];
const out = "../../work/";
fs.mkdirSync(out, { recursive: true });
async function check(phone = false) {
  const page = await browser.newPage({
    viewport: phone
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
    hasTouch: phone,
    isMobile: phone,
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.status() + " " + r.url());
  });
  const goto = async (path) => {
    await page.goto(base + "#/" + path);
    await page.waitForTimeout(180);
  };
  const btn = (name, exact = true) =>
    page.getByRole("button", { name, exact }).first().click();
  const snap = async (n) => {
    await page.screenshot({ path: out + (phone ? "m" : "d") + n + ".png" });
  };
  const png = async (name, action, w, h) => {
    let dl = page.waitForEvent("download");
    await action();
    let path = out + name + ".png";
    await (await dl).saveAs(path);
    let img = await sharp(path).metadata();
    assert.equal(img.width, w);
    assert.equal(img.height, h);
  };
  try {
    await goto("");
    await page.waitForTimeout(970);
    await page.locator(".bottle canvas[data-ready=true]").waitFor();
    await snap("home");
    const can = page.locator(".bottle canvas");
    const rc = await can.boundingBox();
    await page.mouse.move(rc.x + rc.width * 0.5, rc.y + rc.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(rc.x + rc.width * 0.5, rc.y + rc.height * 0.6);
    assert.equal(+(await can.getAttribute("data-rotation")), 0);
    await page.mouse.move(rc.x + rc.width * 0.5 + 114, rc.y + rc.height * 0.6, {
      steps: 6,
    });
    await page.mouse.up();
    assert.ok(+(await can.getAttribute("data-rotation")) > 1);
    await snap("yaw");
    await page.waitForTimeout(2600);
    assert.equal(+(await can.getAttribute("data-rotation")), 0);
    assert.ok(
      await page
        .locator(".tape>div>div")
        .first()
        .evaluate((el) => el.offsetWidth >= innerWidth),
    );
    await page.locator(".discover").evaluate((el) => el.click());
    await page.waitForTimeout(1050);
    assert.ok(Math.abs((await page.locator("#drinks").boundingBox()).y) < 4);
    await goto("");
    await page.waitForTimeout(300);
    if (!phone) {
      await page.screenshot({ fullPage: true, path: out + "full.png" });
      console.log(
        "transfer",
        await page.evaluate(() =>
          performance
            .getEntriesByType("resource")
            .reduce((s, x) => s + x.transferSize, 0),
        ),
      );
    }
    await btn("Next flavor");
    await page.getByText("Shop Blood Orange").click();
    await btn("Rotate 360°", false);
    await page.locator("canvas").waitFor();
    await page.waitForTimeout(480);
    await snap("spin");
    await btn("Inside the can");
    await btn("Shipping & returns");
    await page.waitForTimeout(390);
    assert.equal(
      await page
        .locator(".fold")
        .first()
        .evaluate((el) => el.clientHeight),
      0,
    );
    await btn("6-pack");
    await btn("Increase quantity");
    await btn("Add to bag", false);
    assert.match(await page.locator("dialog").innerText(), /36.00/);
    await btn("Remove");
    await btn("Undo");
    await btn("Close");
    await page.reload();
    await btn("Bag (2)");
    await page.locator("dialog a").first().click();
    await page.getByPlaceholder("Enter code").fill("ice10");
    await btn("Apply");
    await snap("checkout");
    await page.getByText("$32.40").first().waitFor();
    await btn("Place demo order", false);
    await page.getByText("Demo complete").waitFor();
    console.log("checkout", phone);
    await goto("box");
    for (let i = 0; i < 6; i++)
      await page
        .locator(".quant button:last-child")
        .nth(i % 5)
        .click();
    await page.waitForTimeout(500);
    await page.evaluate(() => scrollTo(0, 0));
    await snap("box");
    const first = page.locator('[data-slot="0"]'),
      second = page.locator('[data-slot="1"]');
    await first.dragTo(second);
    assert.match(await first.getAttribute("aria-label"), /Blood Orange/);
    await second.click();
    await btn("Pick Arctic Blue");
    await btn("Add box", false);
    assert.match(await page.locator("dialog").innerText(), /2 × Arctic Blue/);
    await btn("Close");
    await goto("lab");
    await page.locator(".viewer").waitFor();
    await btn("Top");
    await page.waitForTimeout(200);
    await snap("top");
    await btn("Front");
    await btn("Print");
    await page.getByPlaceholder("LIQUID").fill("Monday");
    await btn("Check");
    await btn("Undo", false);
    await btn("Redo", false);
    await btn("Studio");
    await btn("Metal");
    await btn("Save");
    await btn("Close");
    await btn("Share");
    const url = await page.locator("dialog input").inputValue();
    await btn("Close");
    await btn("Reset");
    await page.goto(url);
    await page.waitForTimeout(200);
    await btn("Print");
    assert.equal(await page.getByPlaceholder("LIQUID").inputValue(), "Monday");
    await page.waitForTimeout(390);
    await snap("lab");
    await btn("Export", false);
    await png("poster", () => btn("Download PNG", false), 1080, 1350);
    console.log("design recovered + exported", phone);
    for (let slug of [
      "",
      "drinks",
      "shop",
      "drinks/ultraviolet",
      "shop/burnout-tee",
      "box",
      "lab",

      "culture",
      "culture/from-sketch-to-shelf",
      "about",
      "missing",
    ]) {
      await goto(slug);
      if (!slug) {
        await page.locator(".play").scrollIntoViewIfNeeded();
        await page.waitForTimeout(800);
        await snap("pile");
        await btn("Of course", false);
        await page.waitForTimeout(2000);
        await snap("playing");
      }
      const over = await page.evaluate(
        () => document.body.scrollWidth - window.innerWidth,
      );
      if (over > 1) errors.push("overflow " + slug + " " + over);
    }
  } catch (e) {
    await snap("error");
    throw e;
  } finally {
    await page.close();
  }
}
try {
  await check();
  await check(true);
  assert.deepEqual(errors, []);
  console.log("QA OK");
} finally {
  console.log(errors.slice(0, 6));
  await browser.close();
  await server.close();
}
