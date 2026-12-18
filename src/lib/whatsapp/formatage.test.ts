import { describe, expect, it } from "vitest";

import { lignesWhatsApp, segmentsLigneWhatsApp } from "./formatage";

describe("segmentsLigneWhatsApp", () => {
  it("rend le gras et l'italique WhatsApp", () => {
    expect(segmentsLigneWhatsApp("*APSBEC — Reçu n° 2027-0042*")).toEqual([
      { type: "gras", contenu: "APSBEC — Reçu n° 2027-0042" },
    ]);
    expect(
      segmentsLigneWhatsApp("_Au 12/03/2027 · Mensualité : 2 000 FCFA_"),
    ).toEqual([
      { type: "italique", contenu: "Au 12/03/2027 · Mensualité : 2 000 FCFA" },
    ]);
    expect(
      segmentsLigneWhatsApp("Montant reçu : *10 000 FCFA*"),
    ).toEqual([
      { type: "texte", contenu: "Montant reçu : " },
      { type: "gras", contenu: "10 000 FCFA" },
    ]);
  });

  it("laisse les étoiles isolées intactes", () => {
    expect(segmentsLigneWhatsApp("note * incomplete")).toEqual([
      { type: "texte", contenu: "note * incomplete" },
    ]);
  });
});

describe("lignesWhatsApp", () => {
  it("conserve les lignes vides", () => {
    expect(lignesWhatsApp("*Titre*\n\n_Pied_")).toEqual([
      [{ type: "gras", contenu: "Titre" }],
      [{ type: "texte", contenu: "" }],
      [{ type: "italique", contenu: "Pied" }],
    ]);
  });
});
