import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const server = await preview({
  preview: { port: 4265, host: "127.0.0.1", open: false },
});
const chrome = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await chrome.newPage({ viewport: { width: 1860, height: 970 } });
p.setDefaultTimeout(7000);
const base = server.resolvedUrls.local[0],
  snap = async (name) => p.screenshot({ path: "../../work/" + name + ".png" });
const wait = (t) => p.waitForTimeout(t);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
try {
  await p.addInitScript(() => {
    const write = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      if (this.canvas.className === "hunt" && args[0] === "★")
        window.starRendered = true;
      return write.apply(this, args);
    };
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (this.canvas.className === "hunt") {
        const { e: x, f: y } = this.getTransform();
        if (this.filter.includes("hue-rotate")) window.gold = { x, y };
        if (y < 0) window.fromAbove = true;
      }
      return draw.apply(this, args);
    };
  });
  await p.goto(base + "#/drinks/acid-lime");
  await p.getByText("Add to bag", { exact: false }).click();
  await p.getByText("Keep browsing").click();
  await p.locator('nav a[href="#/culture"]').click();
  await wait(2350);
  console.log("culture", await p.locator("#culture").boundingBox());
  assert.ok(Math.abs((await p.locator("#culture").boundingBox()).y) < 3);
  const tape = await p.locator(".tape").evaluate((el) => {
    const a = el.firstElementChild.getAnimations()[0];
    a.pause();
    return [0, 0.99, 1, 2.6, 5.94, 9.99].every((n) => {
      a.currentTime = a.effect.getTiming().duration * n;
      const r = el.firstElementChild.getBoundingClientRect();
      return r.left < 1 && r.right >= innerWidth;
    });
  });
  assert.ok(tape);
  await p.locator(".play").scrollIntoViewIfNeeded();
  await p.getByText("Of course", { exact: false }).click();
  await wait(2900);
  assert.equal(await p.evaluate(() => !!window.starRendered), false);
  const board = await p.locator(".hunt").boundingBox();
  await p.evaluate(() => (window.fromAbove = false));
  await p.mouse.click(board.x + 300, board.y + 65);
  await wait(150);
  assert.equal(await p.evaluate(() => window.fromAbove), true);
  await wait(1600);
  async function grab() {
    const gold = await p.evaluate(() => window.gold);
    await p.mouse.move(gold.x + board.x, gold.y + board.y);
    await p.mouse.down();
  }
  await grab();
  await wait(470);
  await p.mouse.up();
  await wait(680);
  assert.equal(await p.getByText("You struck gold!").count(), 0);
  await grab();
  await wait(470);
  await snap("holding");
  await wait(820);
  await p.mouse.up();
  await p.getByText("You struck gold!").waitFor();
  await snap("winner");
  await p.getByText("Got it", { exact: false }).click();
  await p.goto(base + "#/checkout");
  await p.getByText("$3.15").waitFor();
  await p.getByText("Express", { exact: false }).first().click();
  await p.getByText("$11.15").waitFor();
  await p.getByText("Place demo order").click();
  assert.equal(
    await p.evaluate(() => localStorage.getItem("liquid.reward")),
    "false",
  );
  await p.goto(base + "#/box");
  await p.getByText("12-pack", { exact: true }).click();
  const pick = p.locator(".pickFlavor").first();
  await pick.dragTo(p.locator('[data-slot="8"]'));
  assert.match(
    await p.locator('[data-slot="8"]').getAttribute("aria-label"),
    /Acid Lime/,
  );
  await p.getByRole("button", { name: "Remove Acid Lime" }).click();
  for (let i = 0; i < 12; i++)
    await p
      .locator(".quant button:last-child")
      .nth(i % 5)
      .click();
  await wait(640);
  await snap("crate12");
  await p.getByText("Add box to bag").click();
  await p.getByText("$33.00").first().waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Navigation, ticker, gold hold & cancellation, drop, discount, delivery and 12-pack passed",
  );
} finally {
  console.log(errors);
  await snap("extra");
  await chrome.close();
  await server.close();
}
