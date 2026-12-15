// Optional double-click edition: all fonts, graphics, scripts and styles embedded.
import fs from "node:fs";
import { build } from "vite";
const read = (p) => fs.readFileSync("public/" + p);
const mime = {
  webp: "image/webp",
  jpg: "image/jpeg",
  svg: "image/svg+xml",
  txt: "text/plain",
};
const files = {};
for (const f of fs.readdirSync("public")) {
  const type = mime[f.split(".").pop()];
  if (type) files[f] = "data:" + type + ";base64," + read(f).toString("base64");
}
const { output } = await build({
  base: "./",
  build: {
    write: false,
    assetsInlineLimit: 9999999,
    rolldownOptions: { output: { codeSplitting: false } },
  },
  plugins: [
    {
      name: "embed-images",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith(".tsx") || !id.includes("/src/")) return;
        return code
          .replace(/(<img[^>]*?src=)\{([^}]+)\}/g, "$1{window.liquidMedia[$2]}")
          .replace('src="lid.webp"', 'src={window.liquidMedia["lid.webp"]}')
          .replace(
            /(\w+\.src\s*=\s*)(d\.image|src)\b/g,
            "$1window.liquidMedia[$2]",
          )
          .replace(
            'href="./credits.txt"',
            'download="credits.txt" href={window.liquidMedia["credits.txt"]}',
          );
      },
    },
  ],
});
let html = output.find((f) => f.fileName === "index.html").source;
const js = output.find((f) => f.type === "chunk").code;
const css = output.find((f) => f.fileName.endsWith(".css")).source;
html = html
  .replace(/<script.*?<\/script>/, "")
  .replace(/<link rel="stylesheet".*?>/, () => "<style>" + css + "</style>")
  .replace("./bolt.svg", files["bolt.svg"])
  .replace("./can0.webp", files["can0.webp"])
  .replace(
    /(<meta\s+property="og:image"\s+content=")[^"]+/,
    (_, prefix) => prefix + files["cover.jpg"],
  )
  .replace(
    "</body>",
    () =>
      "<script>window.liquidMedia=" +
      JSON.stringify(files) +
      '</script><script type="module">' +
      js.replaceAll("</script", "<\\/script") +
      "</script></body>",
  );
fs.writeFileSync("../LIQUID.html", html);
