import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("../../../public/sw.js", import.meta.url), "utf8");

describe("service worker", () => {
  it("précharge la coque et la page hors ligne", () => {
    expect(source).toContain('"/offline.html"');
    expect(source).toContain('"/manifest.webmanifest"');
    expect(source).toContain('"/logo.svg"');
    expect(source).toContain('"/icons/icon-180.png"');
    expect(source).toContain('"/icons/icon-192.png"');
    expect(source).toContain('"/icons/icon-512.png"');
    expect(source).toContain('"/icons/icon-192-maskable.png"');
    expect(source).toContain('"/icons/icon-512-maskable.png"');
    expect(source).toContain('cache.match("/offline.html")');
  });

  it("ne met jamais en cache les données des membres", () => {
    expect(source).toContain('url.pathname.startsWith("/api/")');
    expect(source).toContain('requete.headers.get("RSC")');
    expect(source).toContain('url.searchParams.has("_rsc")');
    expect(source).not.toMatch(/caches\.(open|match|put)\([^)]*\/membres/);
    expect(source).not.toMatch(/caches\.(open|match|put)\([^)]*\/ma-situation/);
    expect(source).not.toContain('"/accueil"');
    expect(source).not.toContain('"/membres"');
    expect(source).not.toContain('"/encaisser"');
  });
});
