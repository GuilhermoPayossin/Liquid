import { preview } from "vite";
import { chromium } from "playwright";
import { posts } from "../src/issue.ts";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import sharp from "sharp";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const server = await preview({
  preview: { host: "127.0.0.1", port: 4208, open: false },
});
const errors = [];
const base = process.argv.includes("--offline")
  ? pathToFileURL(resolve("../LIQUID.html")).href
  : server.resolvedUrls.local[0];
try {
  for (const width of [1440, 390, 768, 320]) {
    const p = await b.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
      hasTouch: width < 768,
      offline: base.startsWith("file"),
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 160));
    });
    p.setDefaultTimeout(6000);
    await p.goto(base + "#/culture");
    await p.locator(".covers").waitFor();
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.querySelectorAll(".covers img")].map((i) => {
          i.loading = "eager";
          return i.decode();
        }),
      );
    });
    const cards = await p
      .locator(".coverLink")
      .evaluateAll((els) =>
        els.map((e) => [
          e.offsetWidth,
          e.offsetHeight,
          e.firstChild.offsetHeight,
        ]),
      );
    assert.equal(cards.length, 6);
    console.log(width, cards);
    if (width === 1440 || width === 390)
      await p
        .locator("#culture")
        .screenshot({ path: "../../work/culture" + width + ".png" });
    const grid = [];
    for (let i = 0; i < 6; i++) {
      if (!i) await p.locator(".coverLink").first().click();
      else await p.locator(".turnPage").click();
      await p.locator(".feature.issue" + i).waitFor();
      await p.waitForTimeout(100);
      await p.evaluate(async () => {
        await Promise.all(
          [...document.querySelectorAll("article img")].map((i) => {
            i.loading = "eager";
            return i.decode();
          }),
        );
      });
      assert.equal(
        await p.locator("h1").getAttribute("aria-label"),
        posts[i].name,
      );
      const over = await p.evaluate(
        () => document.body.scrollWidth - window.innerWidth,
      );
      if (over > 1) errors.push([width, i, over]);
      if (width === 1440 || width === 390) {
        const shot = await p.locator(".spreadHero").screenshot();
        const [w, h] = width === 1440 ? [478, 222] : [252, 422];
        grid.push({
          input: await sharp(shot)
            .resize(w, h, { fit: "contain" })
            .png()
            .toBuffer(),
          left: (i % 3) * w,
          top: Math.floor(i / 3) * h,
        });
        if (!i) {
          await p.evaluate(() => scrollTo(0, 0));
          await p.screenshot({
            path: "../../work/fullStory" + width + ".png",
            fullPage: true,
          });
        }
      }
      await p.locator(".lightbox").click();
      assert.equal(
        await p.locator("figcaption span").innerText(),
        posts[i].captions[0],
      );
      if (!i) {
        const gallery = p.locator(".lightbox");
        await gallery.press("ArrowRight");
        assert.equal(
          await p.locator("figcaption span").innerText(),
          posts[i].captions[1],
        );
        const r = await gallery.boundingBox(),
          x = r.x + r.width * 0.7,
          y = r.y + r.height * 0.5;
        if (width < 768) {
          const session = await p.context().newCDPSession(p);
          for (const [type, dx] of [
            ["touchStart", 0],
            ["touchMove", -45],
            ["touchMove", -82],
            ["touchEnd", 0],
          ])
            await session.send("Input.dispatchTouchEvent", {
              type,
              touchPoints: type === "touchEnd" ? [] : [{ x: x + dx, y }],
            });
          await session.detach();
        } else {
          await p.mouse.move(x, y);
          await p.mouse.down();
          await p.mouse.move(x - 100, y, { steps: 3 });
          await p.mouse.up();
        }
        await p.waitForTimeout(135);
        assert.equal(
          await p.locator("figcaption span").innerText(),
          posts[i].captions[0],
        );
        await p.emulateMedia({ reducedMotion: "no-preference" });
        await p.evaluate(() => scrollTo({ top: 194, behavior: "instant" }));
        await p.waitForTimeout(250);
        const state = await p.evaluate(() => {
          const hero = document.querySelector(".spreadHero"),
            box = hero.querySelector(".fullBleed");
          return {
            dy: +hero.style.getPropertyValue("--dy"),
            read: +document
              .querySelector(".feature")
              .style.getPropertyValue("--read"),
            gap:
              box.querySelector("img").getBoundingClientRect().top -
              box.getBoundingClientRect().top,
          };
        });
        assert.ok(
          state.dy > 0 && state.read > 0 && state.read < 1 && state.gap <= 1,
          JSON.stringify(state),
        );
        await p.emulateMedia({ reducedMotion: "reduce" });
      }
    }
    if (grid.length) {
      const [width2, height] = width === 1440 ? [1434, 444] : [756, 844];
      await sharp({
        create: { width: width2, height, channels: 3, background: "black" },
      })
        .composite(grid)
        .jpeg({ quality: 90 })
        .toFile("../../work/collage" + width + ".jpg");
    }
    await p.locator(".readerBar>a").click();
    await p.locator(".covers").waitFor();
    await p.waitForTimeout(200);
    assert.ok(Math.abs((await p.locator("#culture").boundingBox()).y) < 3);
    assert.ok(cards.every((c) => c.join() === cards[0].join()));
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await b.close();
  await server.close();
}
