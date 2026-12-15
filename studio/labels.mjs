import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import fs from "node:fs";
import sharp from "sharp";
GlobalFonts.registerFromPath("studio/Anton.ttf", "Heavy");
const colors = ["#c1fc00", "#ff531c", "#99062f", "#66d3ff", "#8542ff"];
for (const [i, name] of [
  "ACID LIME",
  "BLOOD ORANGE",
  "BLACK CHERRY",
  "ARCTIC BLUE",
  "ULTRAVIOLET",
].entries()) {
  const c = createCanvas(2400, 2000),
    p = c.getContext("2d"),
    bg = colors[i],
    ink = i === 2 || i === 4 ? "#fff5e4" : "#090908";
  p.fillStyle = bg;
  p.fillRect(0, 0, 2400, 2000);
  p.translate(1200, 0);
  function type(str, x, y, w, h, a = 0, skew = 0, font = "Heavy") {
    p.save();
    p.translate(x, y);
    p.rotate(a);
    p.transform(1, 0, skew, 1, 0, 0);
    p.font = "200px " + font;
    let m = p.measureText(str);
    p.scale(w / m.width, h / m.actualBoundingBoxAscent);
    p.fillText(str, -m.width / 2, m.actualBoundingBoxAscent / 2);
    p.restore();
  }
  p.fillStyle = ink;
  for (let x = -1200; x <= 1200; x += 600) {
    type(
      "LIQUID     /     ENERGY     /     0" + (i + 1) + "     /     " + name,
      x,
      110,
      550,
      32,
      0,
      -0.18,
    );
    p.fillRect(x - 300, 142, 600, 5);
  }
  // screen printed racing stripes
  for (let s of [-1, 1]) {
    p.save();
    p.translate(s * 570, 960);
    p.transform(1, 0, -0.105, 1, 0, 0);
    for (let k = 0; k < 23; k++)
      p.fillRect(-100, k * 68 - 720, 200, 6 + k * 1.6);
    p.restore();
    type(
      "L I Q U I D      /      E N E R G Y      D R I N K",
      s * 420,
      910,
      1220,
      38,
      -Math.PI / 2,
    );
  }
  type("LIQUID", -20, 856, 1290, 565, -Math.PI / 2, -0.195);
  type("®", 235, 270, 83, 82);
  type("E N E R G Y   D R I N K", 307, 1000, 940, 53, -Math.PI / 2);
  p.save();
  p.translate(0, 1660);
  p.transform(1, 0, -0.2, 1, 0, 0);
  p.fillRect(-254, -83, 508, 166);
  p.fillStyle = bg;
  type(name, 0, -3, Math.min(425, name.length * 40), 101);
  p.restore();
  type("330 ML    /    11.2 FL OZ", 0, 1810, 380, 52, 0, 0, "Arial");
  for (let s of [-1, 1]) {
    type("LIQUID", s * 978, 761, 915, 310, -Math.PI / 2, -0.19);
    type("KEEP IT COLD", s * 923, 1390, 365, 57);
    for (let k = 0; k < 46; k++)
      p.fillRect(s * 923 - 184 + k * 8, 1460, 2 + ((k * k) % 5), 175);
  }
  fs.writeFileSync("studio/label" + i + ".png", c.toBuffer("image/png"));
  await sharp("studio/label" + i + ".png")
    .resize(1200)
    .webp({ lossless: true })
    .toFile("public/label" + i + ".webp");
}
