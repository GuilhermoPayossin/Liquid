import sharp from "sharp";
for (const key of ["fruit", "culture", "merch"]) {
  const f = "studio/" + key + ".png";
  let { width, height } = await sharp(f).metadata();
  for (let i = 0; i < 4; i++)
    await sharp(f)
      .extract({
        left: ((i % 2) * width) / 2,
        top: ((i >> 1) * height) / 2,
        width: width / 2,
        height: height / 2,
      })
      .webp({ quality: 87 })
      .toFile("public/" + key + (key === "fruit" ? i + 1 : i) + ".webp");
}
await sharp("studio/lid.png").webp({ quality: 86 }).toFile("public/lid.webp");
await sharp("studio/lime.png")
  .resize(690)
  .webp({ quality: 89 })
  .toFile("public/fruit0.webp");
for (let i = 0; i < 5; i++)
  await sharp("studio/can" + i + ".png")
    .resize(600)
    .webp({ quality: 90 })
    .toFile("public/can" + i + ".webp");
