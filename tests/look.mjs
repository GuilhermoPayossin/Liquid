import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage();
page.on("pageerror", console.error);
page.on("console", (x) => {
  if (x.type() === "error") console.log(x.text());
});
for (const arg of process.argv.slice(2)) {
  const [w, h, path = "", id = ""] = arg.split(":");
  await page.setViewportSize({ width: +w, height: +h });
  await page.goto("http://127.0.0.1:5183/#/" + path);
  await page.waitForTimeout(1400);
  console.log(
    arg,
    await page.title(),
    await page.evaluate(() => document.body.scrollWidth),
  );
  await page.screenshot({ path: "../../work/" + w + id + ".png" });
}
await browser.close();
