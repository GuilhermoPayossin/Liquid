import sharp from "sharp";
// Contact sheets for issue 01. Preserve alpha and keep neighboring frames outside the bleed.
for (let i = 0; i < 4; i++) {
  const x = i % 2,
    y = i >> 1;
  await sharp("studio/second.png")
    .extract({ left: x * 768 + 2, top: y * 512 + 2, width: 764, height: 508 })
    .webp({ quality: 86 })
    .toFile("public/scene" + i + ".webp");
  await sharp("studio/cuts.png")
    .extract({
      left: x ? 632 : 0,
      top: y ? 632 : 0,
      width: x ? 622 : 627,
      height: y ? 622 : 627,
    })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile("public/cut" + i + ".webp");
}
for (let i = 0; i < 2; i++)
  await sharp("studio/pair.png")
    .extract({ left: 0, top: i * 724 + 3, width: 1086, height: 718 })
    .webp({ quality: 88 })
    .toFile("public/culture" + (i + 4) + ".webp");
