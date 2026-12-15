// Frame-accurate capture of the real local production build. Isolated Chrome tab.
// Usage and soundtrack credit in README.md.
import { chromium } from "playwright";
import { preview } from "vite";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { framing } from "./framing.mjs";
import { beat, fps, length, master } from "./sound.mjs";
const folder = process.env.FRAMES || "../../work/take",
  audio = process.env.MUSIC || "../../work/District Four.mp3",
  output = process.argv[2] || "../LIQUID.mp4";
const draft = Number(process.env.DRAFT || 1);
const first = Number(process.env.FIRST || 0),
  last = Number(process.env.LAST || 112);
mkdirSync(folder, { recursive: true });
if (!existsSync(audio))
  throw Error("Provide the original District Four.mp3 via MUSIC (see README)");
if (process.env.ENCODE === "1") {
  await master(folder, audio, output);
  process.exit(0);
}
const server = await preview({
  preview: { host: "127.0.0.1", port: 4310, open: false },
});
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-background-timer-throttling",
  ],
});
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1.5,
});
const cdp = await p.context().newCDPSession(p);
p.on("pageerror", (e) => console.warn("Page error", e.message));
p.setDefaultTimeout(6000);
const at = (b) => Math.round(b * fps * beat);
let ix = 0,
  x = 0,
  y = 0,
  down = false,
  shown = false,
  pulse = -99,
  now = 0,
  virtual = 0;
const tick = async (ms) => {
  if (ms > 0) {
    await p.clock.runFor(ms);
    virtual += ms;
  }
};
async function snap() {
  const clip = framing(
    ix / (fps * beat),
    await p.evaluate(() => window.scrollY),
  );
  const frame = await cdp.send("Page.captureScreenshot", {
    format: "jpeg",
    quality: 96,
    fromSurface: true,
    clip,
    captureBeyondViewport: false,
    optimizeForSpeed: true,
  });
  writeFileSync(
    join(folder, String(ix).padStart(5, "0") + ".jpg"),
    Buffer.from(frame.data, "base64"),
  );
}
const ease = (k) => (1 - Math.cos(Math.PI * k)) / 2;
async function until(end, act) {
  const frame0 = ix,
    frame1 = at(end);
  for (; ix < frame1; ix++) {
    const ms = Math.round((ix * 1000) / fps);
    const diff = ms - now;
    now = ms;
    if (act) await act(ease((ix + 1 - frame0) / (frame1 - frame0)));
    await tick(diff);
    await p.evaluate(
      ({ t, x, y, down, shown, hit }) => {
        window.syncCSS(t);
        const cursor = document.querySelector("#demo-cursor");
        cursor.style.transform =
          "translate3d(" +
          x +
          "px," +
          y +
          "px,0) scale(" +
          (down ? 0.78 : 1) +
          ")";
        cursor.style.opacity = shown ? "1" : "0";
        const ring = cursor.firstElementChild;
        ring.style.transform = "scale(" + (0.2 + hit) + ")";
        ring.style.opacity = hit < 1 ? String(1 - hit) : "0";
      },
      { t: virtual, x, y, down, shown, hit: (ix - pulse) / 12 },
    );
    if (ix % draft === 0) await snap();
  }
}
const go = async (path, sel) => {
  shown = false;
  await p.mouse.move(1, 1);
  await p.evaluate((path) => {
    location.hash = "#/" + path;
  }, path);
  await p.waitForTimeout(125);
  await tick(420);
  await p.waitForSelector(sel, { state: "attached" });
  await tick(72);
  await ready();
};
async function ready() {
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images)
        .filter((i) => i.getAttribute("src"))
        .map(async (i) => {
          i.loading = "eager";
          await i.decode();
        }),
    );
  });
}
async function warm(ms = 750) {
  await p.evaluate((t) => window.syncCSS(t), virtual);
  await tick(ms);
  await p.evaluate((t) => window.syncCSS(t), virtual);
}
const loc = (s) => (typeof s === "string" ? p.locator(s).first() : s);
const pos = async (s, u = 0.5, v = 0.5) => {
  if (Array.isArray(s)) return s;
  const r = await loc(s).boundingBox();
  if (!r) throw Error("Missing shot target: " + s);
  return [r.x + r.width * u, r.y + r.height * v];
};
async function point(a, b) {
  x = a;
  y = b;
  shown = true;
  await p.mouse.move(a, b);
}
async function aim(s, end, u = 0.5, v = 0.5) {
  const [a, b] = await pos(s, u, v);
  if (!end) {
    await point(a, b);
    return;
  }
  const l = x,
    h = y;
  await until(end, (k) => point(l + (a - l) * k, h + (b - h) * k));
}
async function press() {
  pulse = ix;
  down = true;
  await p.mouse.down();
}
async function release() {
  down = false;
  await p.mouse.up();
}
async function tap(s, end) {
  if (s) await aim(s, end);
  pulse = ix;
  await p.mouse.click(x, y);
}
async function scrollTo(s, f = 0, end = 0) {
  const [a, b] = await p.evaluate(
    ([sel, f]) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return [scrollY, scrollY + r.y + (r.height - innerHeight) * f];
    },
    [s, f],
  );
  const set = (k) =>
    p.evaluate(
      (v) => {
        scrollTo({ top: v, behavior: "instant" });
        window.dispatchEvent(new Event("scroll"));
      },
      a + (b - a) * k,
    );
  if (end) await until(end, set);
  else await set(1);
}
const btn = (s) => p.getByRole("button", { name: s, exact: true }).first();
const title = async () => {
  shown = false;
  await p.evaluate(async () => {
    const layer = document.createElement("div");
    layer.id = "outro";
    layer.innerHTML = `<style>
  #outro {background:#10100e;color:#c9ff06;position:fixed;inset:0;isolation:isolate;overflow:hidden;z-index:1001;display:flex;align-items:center;justify-content:center}
  #outro .logo{font-size:335px;left:-23px;top:-25px;line-height:1;transform:rotate(-7deg) skew(-13deg) scaleX(1.14);transform-origin:center}
  #outro .logo sup{font-size:.19em;top:9%}
  #outro .creditBox{position:absolute;bottom:44px;left:60px;right:60px;color:#f4f3eb;border-top:1px solid #f4f3eb70;padding-top:20px;font-size:20px;font-weight:630;display:flex;align-items:center;justify-content:space-between;line-height:1.4}
  #outro .creditBox div:last-child{text-align:right;font-size:18px;color:#deded8}
  #outro .creditBox span {color:#c9ff06}
  #outro .reelTop{position:absolute;top:46px;left:60px;right:60px;display:flex;justify-content:space-between;font-size:20px;color:#f4f3eb}
  #outro .reelTop i{width:130px;background:repeating-linear-gradient(to right,#c9ff06 0 3px,transparent 3px 5px,#c9ff06 5px 6px,transparent 6px 9px,#c9ff06 9px 15px,transparent 15px 17px)}
  </style>
  <div class="reelTop micro">A web project by Guilhermo<i></i></div>
  <div class="logo">LIQUID<sup>®</sup></div>
  <div class="creditBox"><div><span>Music</span> &nbsp; District Four — Kevin MacLeod<br>incompetech.com &nbsp; / &nbsp; ISRC USUAN1600039</div>
  <div>CC BY 4.0 &nbsp; · &nbsp; Excerpt edited for timing and volume<br>https://creativecommons.org/licenses/by/4.0/</div></div>`;
    document.body.appendChild(layer);
    await document.fonts.ready;
  });
};
async function shoot(start, code) {
  if (start < first || start >= last) return;
  ix = at(start);
  now = Math.round((ix * 1000) / fps);
  console.log(
    "Take",
    start,
    "frame",
    ix,
    new Date().toTimeString().slice(0, 8),
  );
  await code();
}
try {
  const start = new Date("2026-01-01T00:00:00Z");
  await p.clock.install({ time: start });
  await p.clock.pauseAt(new Date(start.getTime() + 1500));
  await p.goto(server.resolvedUrls.local[0]);
  await p.evaluate(() => {
    const times = new WeakMap();
    window.syncCSS = (t) => {
      for (const a of document.getAnimations()) {
        if (!times.has(a)) {
          times.set(a, t);
          a.pause();
        }
        a.currentTime = t - times.get(a);
      }
    };
    const cursor = document.createElement("div");
    cursor.id = "demo-cursor";
    cursor.style.cssText =
      "pointer-events:none;position:fixed;left:0;top:0;z-index:999;opacity:0;transform-origin:0 0";
    cursor.innerHTML =
      '<div style="position:absolute;left:-23px;top:-23px;width:46px;height:46px;border-radius:50%;border:2px solid white;box-shadow:0 0 0 1px #12121280;opacity:0"></div><svg width="30" height="37" viewBox="0 0 30 37" style="filter:drop-shadow(0px 2px 2px #0006)"><path d="M2 2 L3 30 L10 23 L16 35 L22 32 L16 21 L27 21 Z" fill="#fff" stroke="#10100e" stroke-width="2.1" stroke-linejoin="round"/></svg>';
    document.body.appendChild(cursor);
  });
  await tick(100);
  await ready();
  await p.waitForTimeout(200);
  await tick(920);
  await p.waitForSelector(".bottle canvas[data-ready=true]", {
    state: "attached",
  });
  await warm(1300);
  await shoot(0, async () => {
    await until(0.45);
    await point(891, 550);
    await aim(".bottle canvas", 1.5, 0.18, 0.56);
    await press();
    await aim([x + 349, y - 22], 6);
    await release();
    await aim(".arrows button:last-child", 8);
    for (let i = 0; i < 4; i++) {
      await tap();
      await tick(16);
      await p.waitForSelector(".bottle canvas[data-ready=true]", {
        state: "attached",
      });
      await until(10 + i * 2);
    }
    shown = false;
    await scrollTo(".lineup", 0.5, 18.6);
    await until(20);
    await scrollTo(".inside", 0, 22);
    await until(23.6);
    await scrollTo(".inside", 1, 26.7);
    await until(28);
  });
  await shoot(28, async () => {
    await scrollTo(".promo", 0.5);
    await aim(".swatches button:nth-child(2)");
    await tap(".swatches button:nth-child(3)", 29.2);
    await tap(".swatches button:nth-child(4)", 30.5);
    await aim(".promo .btn", 31.8);
    await until(32);
    await tap();
  });
  await shoot(32, async () => {
    await go("lab?color=88e2ff", ".bench canvas");
    await warm();
    await aim(".labnav button");
    await tap(btn("Print"), 33.5);
    await until(34.3);
    await tap("input[placeholder=LIQUID]", 35.3);
    await p.keyboard.press("Control+a");
    let i = 0;
    for (const c of "FRIDAY") {
      await p.keyboard.insertText(c);
      await until(35.5 + 0.43 * ++i);
    }
    await tap(btn("Check"), 39.2);
    await tap(".labnav button:last-child", 40.8);
    await tap(btn("Metal"), 42.2);
    await aim(".bench canvas", 43.55, 0.22, 0.54);
    await press();
    await aim([x + 349, y + 5], 47.4);
    await release();
    await until(48);
  });
  await shoot(48, async () => {
    await go("box", ".crate canvas");
    await warm();
    await aim(".quant button:last-child");
    for (let i = 0; i < 6; i++) {
      await tap(
        p.locator(".quant button:last-child").nth([0, 1, 2, 3, 4, 0][i]),
        49 + i * 1.05,
      );
    }
    await aim('[data-slot="0"]', 55.5);
    await press();
    await aim('[data-slot="4"]', 57.35);
    await release();
    await until(60);
  });

  await shoot(60, async () => {
    await go("shop", ".shelf");
    await warm(260);
    await aim(".productLink", 0, 0.44, 0.46);
    await until(61.25);
    await aim(p.locator(".productLink").nth(1), 63);
    await until(64.25);
    await aim(p.locator(".productLink").nth(2), 65.35);
    await until(66.3);
    await tap(".shopTools button:last-child", 68);
    await until(69.4);
    await aim(".productLink", 70.2);
    await tap(".quickTrigger", 71.6);
    await until(72.8);
    await tap(".pickTray button:nth-child(3)", 73.8);
    await p.waitForSelector("dialog");
    await until(76);
    await p.keyboard.press("Escape");
  });
  await shoot(76, async () => {
    await go("", ".covers");
    await scrollTo("#culture");
    await warm();
    await aim(".coverLink", 0, 0.6, 0.48);
    await until(77.2);
    await aim(p.locator(".coverLink").nth(1), 79.6);
    await until(81);
    await tap();
    await p.waitForSelector(".spreadHero");
    await ready();
    await tick(48);
    shown = false;
    await until(84.5);
    await scrollTo(".quoteBand", 0.5, 87);
    await until(89);
  });
  await shoot(89, async () => {
    await go("", ".play");
    await scrollTo(".play", 0.5);
    await p.waitForTimeout(180);
    await tick(500);
    await p.waitForSelector(".huntCard");
    await warm();
    await aim(".huntCard button");
    await until(90.5);
    await tap();
    shown = false;
    await until(96.3);
    await aim(".hunt", 0, 0.3, 0.22);
    await tap();
    await aim(".hunt", 97.8, 0.5, 0.18);
    await tap();
    await aim(".hunt", 99, 0.7, 0.26);
    await tap();
    shown = false;
    await until(102);
  });
  await shoot(102, async () => {
    await title();
    await until(112, (k) =>
      p.evaluate((k) => {
        const mark = document.querySelector("#outro .logo");
        mark.style.scale = String(0.92 + 0.09 * k);
      }, k),
    );
  });
} catch (e) {
  console.warn(
    await p.evaluate(() => [
      location.hash,
      document.querySelector("main").innerText.slice(0, 250),
      document.querySelector(".bottle")?.innerHTML.slice(-500),
    ]),
  );
  throw e;
} finally {
  await browser.close();
  await server.close();
}
if (!process.env.CAPTURE_ONLY && draft === 1 && first === 0 && last === 112)
  await master(folder, audio, output);
