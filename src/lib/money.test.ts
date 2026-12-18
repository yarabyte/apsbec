import { describe, expect, it } from "vitest";
import { formatFCFA, formatMontant, parseMontant } from "./money";

const ESPACE = "\u00A0";

describe("formatFCFA", () => {
  it("affiche 10 000 avec des espaces insécables", () => {
    expect(formatFCFA(10000)).toBe(`10${ESPACE}000${ESPACE}FCFA`);
  });

  it("groupe les milliers", () => {
    expect(formatFCFA(2000)).toBe(`2${ESPACE}000${ESPACE}FCFA`);
    expect(formatFCFA(1_000_000)).toBe(`1${ESPACE}000${ESPACE}000${ESPACE}FCFA`);
  });

  it("n'ajoute pas de groupe sous 1000", () => {
    expect(formatFCFA(0)).toBe(`0${ESPACE}FCFA`);
    expect(formatFCFA(500)).toBe(`500${ESPACE}FCFA`);
  });

  it("affiche un montant négatif", () => {
    expect(formatFCFA(-1500)).toBe(`-1${ESPACE}500${ESPACE}FCFA`);
  });

  it("refuse les décimales", () => {
    expect(() => formatFCFA(10.5)).toThrow(/entier/i);
  });
});

describe("formatMontant", () => {
  it("groupe les milliers sans le suffixe", () => {
    expect(formatMontant(1000)).toBe(`1${ESPACE}000`);
    expect(formatMontant(10000)).toBe(`10${ESPACE}000`);
  });
});

describe("parseMontant", () => {
  it("lit un entier simple", () => {
    expect(parseMontant("10000")).toBe(10000);
    expect(parseMontant("0")).toBe(0);
  });

  it("ignore les espaces et le suffixe FCFA", () => {
    expect(parseMontant("10 000")).toBe(10000);
    expect(parseMontant(`10${ESPACE}000${ESPACE}FCFA`)).toBe(10000);
    expect(parseMontant("2 000 fcfa")).toBe(2000);
  });

  it("refuse les décimales avec un point ou une virgule", () => {
    expect(() => parseMontant("10.5")).toThrow(/invalide/i);
    expect(() => parseMontant("10,5")).toThrow(/invalide/i);
    expect(() => parseMontant("10 000,00")).toThrow(/invalide/i);
  });

  it("refuse les valeurs négatives", () => {
    expect(() => parseMontant("-100")).toThrow(/invalide/i);
    expect(() => parseMontant("-0")).toThrow(/invalide/i);
  });

  it("refuse le vide et le texte", () => {
    expect(() => parseMontant("")).toThrow(/invalide/i);
    expect(() => parseMontant("dix")).toThrow(/invalide/i);
    expect(() => parseMontant("1e3")).toThrow(/invalide/i);
  });

  it("relit ce que formatFCFA produit", () => {
    expect(parseMontant(formatFCFA(10000))).toBe(10000);
    expect(parseMontant(formatFCFA(0))).toBe(0);
  });
});
