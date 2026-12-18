import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("manifest", () => {
  it("décrit l'application installable", () => {
    const manifest = JSON.parse(
      readFileSync("public/manifest.webmanifest", "utf8"),
    );

    expect(manifest.name).toBe("APSBEC Gestion");
    expect(manifest.short_name).toBe("APSBEC");
    expect(manifest.theme_color).toBe("#279F14");
    expect(manifest.background_color).toBe("#FFFFFF");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/");
    expect(manifest.icons).toEqual([
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-192-maskable.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ]);
  });

  it("publie les icônes any, maskable et apple-touch", () => {
    expect(existsSync("public/icons/icon-180.png")).toBe(true);
    expect(existsSync("public/icons/icon-192.png")).toBe(true);
    expect(existsSync("public/icons/icon-512.png")).toBe(true);
    expect(existsSync("public/icons/icon-192-maskable.png")).toBe(true);
    expect(existsSync("public/icons/icon-512-maskable.png")).toBe(true);
  });
});
