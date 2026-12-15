// @ts-expect-error The UMD build ships without declarations.
import spectral from "spectral.js";
export const base = {
  name: "LIQUID",
  color: "#c6fa09",
  ink: "#101010",
  mix: "#ff410d",
  ratio: 0,
  mode: "Paint",
  finish: "Gloss",
  pattern: "Solid",
  mark: "Bolt",
  x: 50,
  y: 93,
  size: 85,
  tilt: 0,
  font: "Block",
  light: "Studio",
};
export type Design = typeof base;
export const opts = {
  mode: ["Paint", "RGB"],
  finish: ["Gloss", "Matte", "Metal", "Prism"],
  pattern: ["Solid", "Stripes", "Dots", "Check", "Ripple"],
  font: ["Block", "Mono", "Sans"],
  mark: ["Bolt", "Star", "Smile", "None"],
  light: ["Studio", "Sunset", "Ice"],
};
export function sanitize(raw: unknown): Design {
  const d = { ...base };
  if (!raw || typeof raw !== "object") return d;
  for (const [key, v] of Object.entries(raw)) {
    if (!Object.hasOwn(base, key)) continue;
    if (key === "name" && typeof v === "string") {
      d.name = Array.from(v).slice(0, 13).join("");
      continue;
    }
    if (
      ["color", "ink", "mix"].includes(key) &&
      typeof v === "string" &&
      /^#[0-9a-f]{6}$/i.test(v)
    )
      Object.assign(d, { [key]: v });
    if (Object.hasOwn(opts, key) && opts[key as keyof typeof opts].includes(v))
      Object.assign(d, { [key]: v });
    if (["size", "tilt", "ratio", "x", "y"].includes(key) && Number.isFinite(v))
      Object.assign(d, {
        [key]: Math.max(
          key === "tilt" ? -180 : key === "size" ? 30 : 0,
          Math.min(["tilt", "size"].includes(key) ? 180 : 100, v),
        ),
      });
  }
  return d;
}
export function initial() {
  const qp = new URLSearchParams(location.hash.split("?")[1]);
  try {
    if (qp.has("can")) return sanitize(JSON.parse(qp.get("can")!));
  } catch {}
  return sanitize({ color: "#" + qp.get("color") });
}
export function blend(d: Design) {
  const t = d.ratio / 100;
  if (!t || t === 1) return t ? d.mix : d.color;
  if (d.mode === "Paint")
    return spectral
      .mix([new spectral.Color(d.color), 1 - t], [new spectral.Color(d.mix), t])
      .toString();
  const val = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
  return (
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(val(d.color, i) * (1 - t) + val(d.mix, i) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
export function paint(c: HTMLCanvasElement, d: Design) {
  c.width = 1800;
  c.height = 1500;
  const p = c.getContext("2d")!,
    bg = blend(d);
  p.fillStyle = bg;
  p.fillRect(0, 0, c.width, c.height);
  p.fillStyle = p.strokeStyle = d.ink;
  p.globalAlpha = 0.24;
  switch (d.pattern) {
    case "Dots":
      for (let x = 0; x < 1800; x += 42)
        for (let y = 0; y < 1500; y += 42) {
          p.beginPath();
          p.arc(x, y, 10, 0, 7);
          p.fill();
        }
      break;
    case "Stripes":
      p.save();
      p.transform(1, 0, -0.6, 1, 0, 0);
      for (let x = 0; x < 2800; x += 80) p.fillRect(x, 0, 34, 1500);
      p.restore();
      break;
    case "Check":
      for (let x = 0; x < 1800; x += 90)
        for (let y = x % 180; y < 1500; y += 180) p.fillRect(x, y, 90, 90);
      break;
    case "Ripple":
      p.lineWidth = 12;
      for (let r = 15; r < 1300; r += 32) {
        p.beginPath();
        p.arc(780, 830, r, 0, 7);
        p.stroke();
      }
  }
  p.globalAlpha = 1;
  p.textAlign = "center";
  p.textBaseline = "middle";
  for (const x of [0, 900, 1800]) {
    p.font = '24px "Maple Mono"';
    p.fillText("LIQUID    /    STUDIO SERIES    /    330 ML", x, 107);
    p.fillRect(x - 450, 133, 900, 4);
    p.fillRect(x - 450, 1353, 900, 4);
    p.fillText("MADE IN THE LAB", x, 1390);
    p.save();
    p.translate(x, 660);
    p.rotate(-Math.PI / 2);
    p.transform(1, 0, -0.16, 1, 0, 0);
    const title = (d.name || "LIQUID").toUpperCase();
    p.font =
      d.font === "Block"
        ? "440px Anton"
        : d.font === "Mono"
          ? 'bold 400px "Maple Mono"'
          : '950 440px "Mona Sans Variable"';
    p.scale(925 / p.measureText(title).width, 1);
    p.fillText(title, 0, 0);
    p.restore();
  }
  if (d.mark === "None") return;
  p.save();
  p.translate(600 + d.x * 6, 180 + d.y * 11.6);
  p.scale(d.size / 100, d.size / 100);
  p.rotate((d.tilt * Math.PI) / 180);
  p.beginPath();
  p.arc(0, 0, 94, 0, 7);
  p.fill();
  p.fillStyle = bg;
  if (d.mark === "Bolt") {
    p.fill(new Path2D("M0 -66H58L6 -12H47L-47 70L-15 10H-56Z"));
  }
  if (d.mark === "Star") {
    p.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 28 : 75;
      p.lineTo(
        Math.cos((i * Math.PI) / 8) * r,
        Math.sin((i * Math.PI) / 8) * r,
      );
    }
    p.closePath();
    p.fill();
  }
  if (d.mark === "Smile") {
    p.fillRect(-36, -43, 17, 45);
    p.fillRect(20, -43, 17, 45);
    p.strokeStyle = bg;
    p.lineWidth = 12;
    p.beginPath();
    p.arc(0, -2, 61, 0.3, Math.PI - 0.3);
    p.stroke();
  }
  p.restore();
}
export const formats = {
  Poster: [1080, 1350],
  Square: [1080, 1080],
  Story: [1080, 1920],
  Desktop: [1920, 1080],
  Cutout: [1080, 1920],
  Studio: [2160, 2160],
};
export function exportArt(
  can: HTMLCanvasElement,
  d: Design,
  format: keyof typeof formats,
) {
  const c = document.createElement("canvas");
  [c.width, c.height] = formats[format];
  const w = c.width,
    h = c.height,
    m = Math.min(w, h),
    p = c.getContext("2d")!;
  if (format !== "Cutout") {
    p.fillStyle = format === "Studio" ? "#ffffff" : blend(d);
    p.fillRect(0, 0, w, h);
    if (format !== "Studio") {
      p.fillStyle = d.ink;
      p.textAlign = "center";
      p.textBaseline = "middle";
      p.font = h * 0.55 + "px Anton";
      p.fillText((d.name || "LIQUID").toUpperCase(), w / 2, h * 0.5, w * 0.94);
      p.font = m * 0.032 + 'px "Maple Mono"';
      p.fillText("LIQUID     /     STUDIO SERIES", w / 2, h * 0.944);
    }
  }
  p.translate(w / 2, h * 0.49);
  const s = Math.min(h * 0.89, w * 1.35);
  if (!["Studio", "Cutout"].includes(format)) {
    p.rotate(0.23);
    p.shadowBlur = 38;
    p.shadowColor = "#0007";
    p.shadowOffsetY = 26;
  }
  p.drawImage(can, (-s * 3) / 11, -s / 2, (s * 6) / 11, s);
  download(c, "liquid-" + format);
}
export function download(c: HTMLCanvasElement, name: string) {
  c.toBlob((b) => {
    if (!b) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = name + ".png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  });
}
