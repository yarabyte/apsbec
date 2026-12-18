import { describe, expect, it } from "vitest";
import { formatPhone, lienAppel, lienWhatsApp, normalizePhone } from "./phone";

const NORMALISE = "+237677123456";
const AFFICHE = "+237 677 12 34 56";

describe("normalizePhone", () => {
  it("accepte un numéro local avec des espaces", () => {
    expect(normalizePhone("677 12 34 56")).toBe(NORMALISE);
  });

  it("accepte l'indicatif 237 sans le signe plus", () => {
    expect(normalizePhone("237677123456")).toBe(NORMALISE);
  });

  it("accepte le format +237 avec des espaces", () => {
    expect(normalizePhone("+237 677 12 34 56")).toBe(NORMALISE);
  });

  it("accepte le préfixe international 00", () => {
    expect(normalizePhone("00237677123456")).toBe(NORMALISE);
  });

  it("accepte le préfixe 00 avec des espaces", () => {
    expect(normalizePhone("00237 677 12 34 56")).toBe(NORMALISE);
  });

  it("accepte neuf chiffres collés", () => {
    expect(normalizePhone("677123456")).toBe(NORMALISE);
  });

  it("accepte un numéro déjà normalisé", () => {
    expect(normalizePhone(NORMALISE)).toBe(NORMALISE);
  });

  it("accepte les tirets et les espaces autour", () => {
    expect(normalizePhone("  +237 677-12-34-56  ")).toBe(NORMALISE);
  });

  it("refuse un numéro trop court", () => {
    expect(() => normalizePhone("12345")).toThrow(/invalide/i);
  });

  it("refuse un indicatif d'un autre pays", () => {
    expect(() => normalizePhone("+33612345678")).toThrow(/invalide/i);
  });

  it("refuse une chaîne vide", () => {
    expect(() => normalizePhone("   ")).toThrow(/invalide/i);
  });

  it("refuse les lettres", () => {
    expect(() => normalizePhone("677ABC456")).toThrow(/invalide/i);
  });
});

describe("formatPhone", () => {
  it("affiche le numéro groupé", () => {
    expect(formatPhone("677123456")).toBe(AFFICHE);
    expect(formatPhone("+237 677 12 34 56")).toBe(AFFICHE);
  });

  it("refuse un numéro invalide", () => {
    expect(() => formatPhone("123")).toThrow(/invalide/i);
  });
});

describe("liens", () => {
  it("ouvre l'appel et WhatsApp sans le signe plus", () => {
    expect(lienAppel("677 12 34 56")).toBe("tel:+237677123456");
    expect(lienWhatsApp("+237 677 12 34 56")).toBe("https://wa.me/237677123456");
  });
});
