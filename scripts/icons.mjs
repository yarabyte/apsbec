import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const tailles = [192, 512];

await mkdir("public/icons", { recursive: true });

for (const taille of tailles) {
  await sharp("public/logo.svg")
    .resize(taille, taille, { fit: "cover" })
    .png()
    .toFile(`public/icons/icon-${taille}.png`);
}
