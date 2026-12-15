import sharp from "sharp";
// Split the original transparent sheet. The stickers extend a few pixels left of the midline.
for (const [i, [left, top, width, height]] of [
  [0, 0, 622, 620],
  [630, 0, 624, 620],
  [0, 632, 590, 622],
  [611, 632, 643, 622],
].entries()) {
  await sharp("studio/gear.png")
    .extract({ left, top, width, height })
    .webp({ quality: 91, alphaQuality: 95 })
    .toFile("public/gear" + i + ".webp");
}
