import { mkdir } from "node:fs/promises";
import sharp from "sharp";

await mkdir("public/icons", { recursive: true });

const logo = "public/logo.svg";

/** Icônes « any » : logo plein cadre. */
for (const taille of [180, 192, 512]) {
  await sharp(logo)
    .resize(taille, taille, { fit: "cover" })
    .png()
    .toFile(`public/icons/icon-${taille}.png`);
}

/**
 * Icônes maskable : logo à ~60 % au centre, marge ~20 % sur fond blanc
 * (zone de sécurité Android).
 */
for (const taille of [192, 512]) {
  const logoTaille = Math.round(taille * 0.6);
  const offset = Math.round((taille - logoTaille) / 2);
  const calque = await sharp(logo)
    .resize(logoTaille, logoTaille, { fit: "contain", background: "#FFFFFF" })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: taille,
      height: taille,
      channels: 3,
      background: "#FFFFFF",
    },
  })
    .composite([{ input: calque, left: offset, top: offset }])
    .png()
    .toFile(`public/icons/icon-${taille}-maskable.png`);
}

console.log("Icônes PWA générées dans public/icons/.");
