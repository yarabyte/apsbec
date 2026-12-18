import { TypeMesure } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { textePartageMesures } from "@/lib/whatsapp/mesures";

describe("textePartageMesures", () => {
  it("produit un résumé chronologique avec évolution", () => {
    const texte = textePartageMesures(TypeMesure.POIDS, [
      { date: new Date("2026-12-18T00:00:00.000Z"), valeur: 720 },
      { date: new Date("2026-12-10T00:00:00.000Z"), valeur: 725 },
      { date: new Date("2026-12-01T00:00:00.000Z"), valeur: 730 },
    ]);
    expect(texte).toContain("*APSBEC — Mes mesures (poids)*");
    expect(texte).toContain("18/12/2026 : 72\u00A0kg");
    expect(texte).toContain("_Évolution : −1\u00A0kg_");
  });

  it("signale l’absence de mesures", () => {
    expect(textePartageMesures(TypeMesure.TAILLE, [])).toContain(
      "_Aucune mesure._",
    );
  });
});
