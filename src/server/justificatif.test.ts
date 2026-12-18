import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { TAILLE_MAX_STOCKEE } from "@/lib/depenses/image";
import { preparerJustificatif, typeImageReel } from "@/server/justificatif";
import {
  cheminRelatifJustificatif,
  resoudreJustificatif,
} from "@/server/stockage-justificatif";

describe("type réel d'une image", () => {
  it("reconnaît un JPEG et refuse un fichier texte ou un HEIC", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
    expect(typeImageReel(jpeg)).toBe("jpeg");
    expect(typeImageReel(Buffer.from("pas une image"))).toBeNull();

    const heic = Buffer.concat([
      Buffer.from([0x00, 0x00, 0x00, 0x18]),
      Buffer.from("ftypheic"),
      Buffer.alloc(8),
    ]);
    expect(typeImageReel(heic)).toBe("heic");
  });
});

describe("préparation sharp", () => {
  it("retire les métadonnées EXIF et produit un JPEG", async () => {
    const brut = await sharp({
      create: {
        width: 32,
        height: 24,
        channels: 3,
        background: { r: 20, g: 160, b: 40 },
      },
    })
      .jpeg()
      .toBuffer();
    const marque = await sharp(brut)
      .withMetadata({
        exif: { IFD0: { ImageDescription: "SECRET-EXIF-APSBEC" } },
      })
      .jpeg()
      .toBuffer();

    const avant = await sharp(marque).metadata();
    expect(avant.exif).toBeDefined();

    const sortie = await preparerJustificatif(marque);
    const apres = await sharp(sortie).metadata();
    expect(apres.format).toBe("jpeg");
    expect(apres.exif).toBeUndefined();
    expect(apres.width).toBeLessThanOrEqual(1600);
    expect(apres.height).toBeLessThanOrEqual(1600);
    expect(sortie.includes(Buffer.from("SECRET-EXIF-APSBEC"))).toBe(false);
    expect(sortie.length).toBeLessThan(TAILLE_MAX_STOCKEE);
  });

  it("convertit un PNG en JPEG", async () => {
    const png = await sharp({
      create: {
        width: 16,
        height: 16,
        channels: 4,
        background: { r: 255, g: 255, b: 255, alpha: 0 },
      },
    })
      .png()
      .toBuffer();

    expect(typeImageReel(png)).toBe("png");
    const sortie = await preparerJustificatif(png);
    expect(typeImageReel(sortie)).toBe("jpeg");
  });

  it("ramène une photo de 4 Mo sous 400 Ko", async () => {
    const largeur = 3200;
    const hauteur = 2400;
    const pixels = Buffer.allocUnsafe(largeur * hauteur * 3);
    randomBytes(pixels.length).copy(pixels);
    const photo = await sharp(pixels, {
      raw: { width: largeur, height: hauteur, channels: 3 },
    })
      .jpeg({ quality: 90 })
      .toBuffer();

    expect(photo.length).toBeGreaterThanOrEqual(4 * 1024 * 1024);

    const sortie = await preparerJustificatif(photo);
    expect(sortie.length).toBeLessThan(TAILLE_MAX_STOCKEE);
    const meta = await sharp(sortie).metadata();
    expect(meta.format).toBe("jpeg");
    expect(meta.exif).toBeUndefined();
    expect(meta.width).toBeLessThanOrEqual(1600);
    expect(meta.height).toBeLessThanOrEqual(1600);
  }, 30_000);

  it("refuse un fichier qui n'est pas une image", async () => {
    await expect(preparerJustificatif(Buffer.from("bonjour"))).rejects.toThrow(
      /pas une image/,
    );
  });
});

describe("chemin de stockage", () => {
  it("reste sous le dossier d'upload", () => {
    const relatif = cheminRelatifJustificatif(2027, "a".repeat(32));
    expect(relatif).toBe(`justificatifs/2027/${"a".repeat(32)}.jpg`);
    const absolu = resoudreJustificatif("/data/uploads", relatif);
    expect(absolu.endsWith(relatif)).toBe(true);
    expect(() => resoudreJustificatif("/data/uploads", "../secret.jpg")).toThrow(
      /invalide/,
    );
    expect(() =>
      resoudreJustificatif("/data/uploads", "justificatifs/2027/../x.jpg"),
    ).toThrow(/invalide/);
  });
});
