// Optical framing for the demo only, in CSS pixels and musical beats.
export function framing(b, scrollY) {
  const ease = (from, to) =>
    (1 -
      Math.cos(Math.PI * Math.min(1, Math.max(0, (b - from) / (to - from))))) /
    2;
  let z = 1,
    x = 0.5,
    y = 0.5;
  if (b < 8) {
    z = 1 + 0.255 * (ease(1, 3.5) - ease(4.6, 7.4));
  }
  if (b >= 27.95 && b < 31.96) {
    z = 1.245;
    x = 0.31;
  }
  if (b >= 32 && b < 48) {
    z = 1 + 0.26 * (ease(33.6, 35.6) - ease(39.3, 41.5));
    x = 0.94;
    y = 0.57;
  }
  if (b >= 48 && b < 60) {
    z = 1 + 0.36 * ease(53.8, 56.5);
    x = 0.025;
    y = 0.53;
  }
  if (b >= 60 && b < 76) {
    z = 1 + 1.065 * (ease(69.3, 71.9) - ease(73.75, 74.75));
    x = 0.045;
    y = 0.68;
  }
  if (b >= 81 && b < 89) {
    z = 1 + 0.55 * ease(85.8, 88.65);
    y = 0.5;
  }
  if (b >= 88.95 && b < 101.95) {
    z = 2.08 - 0.73 * ease(90.4, 93.5) + 0.25 * ease(96, 101.7);
    y = 0.5;
  }
  const w = 1440 / z,
    h = 900 / z;
  return {
    x: (1440 - w) * x,
    y: scrollY + (900 - h) * y,
    width: w,
    height: h,
    scale: z * 1.2,
  };
}
