import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage();
p.on("pageerror", console.log);
const snap = async (n) => {
  await p.waitForTimeout(400);
  await p.screenshot({ path: "../../work/" + n + ".png" });
};
for (const [width, height] of [
  [1536, 864],
  [390, 844],
  [320, 640],
  [768, 1024],
  [1024, 720],
]) {
  await p.setViewportSize({ width, height });
  await p.goto("http://127.0.0.1:5183/");
  await p.waitForTimeout(970);
  await snap("home" + width);
  if (width === 1536 || width === 390) {
    await p.getByRole("button", { name: "Next flavor" }).click();
    await p.waitForTimeout(730);
    await snap("orange" + width);
    await p.getByRole("button", { name: "Next flavor" }).click();
    await p.waitForTimeout(730);
    await snap("cherry" + width);
    for (const k of [0, 0.96]) {
      await p.evaluate((k) => {
        const r = document.querySelector(".inside").getBoundingClientRect();
        scrollBy(0, r.top + (r.height - innerHeight) * k);
      }, k);
      await snap("zoom" + width + Math.round(k));
    }
  }
  for (const route of [
    "",
    "drinks",
    "box",
    "lab",
    "shop",

    "drinks/blood-orange",
    "culture",
    "about",
    "checkout",
  ]) {
    await p.goto("http://127.0.0.1:5183/#/" + route);
    await p.waitForTimeout(180);
    const res = await p.evaluate(() =>
      Array.from(document.querySelectorAll("body *"))
        .filter(
          (el) =>
            el.getBoundingClientRect().right > innerWidth + 1 &&
            !el.closest(".hero,.tape,.grain,.ingredients,.inside"),
        )
        .map((el) => el.tagName + el.className),
    );
    if (res.length) console.log(width, route, res.slice(0, 8));
  }
}
await b.close();
