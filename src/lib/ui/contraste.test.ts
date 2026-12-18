import { describe, expect, it } from "vitest";

import { COULEURS, contraste } from "@/lib/ui/contraste";

const SEUIL_AA = 4.5;

describe("contraste des couleurs d'interface", () => {
  it("garde le texte blanc lisible sur le vert foncé et le rouge", () => {
    expect(contraste(COULEURS.primaireTexte, COULEURS.primaire)).toBeGreaterThanOrEqual(
      SEUIL_AA,
    );
    expect(contraste(COULEURS.dangerTexte, COULEURS.danger)).toBeGreaterThanOrEqual(
      SEUIL_AA,
    );
  });

  it("pose le jaune sur un texte foncé", () => {
    expect(contraste(COULEURS.texte, COULEURS.jaune)).toBeGreaterThanOrEqual(SEUIL_AA);
    expect(contraste("#FFFFFF", COULEURS.jaune)).toBeLessThan(SEUIL_AA);
  });

  it("garde le texte courant lisible sur le fond et les pastilles claires", () => {
    expect(contraste(COULEURS.texte, COULEURS.fond)).toBeGreaterThanOrEqual(SEUIL_AA);
    expect(contraste(COULEURS.secondaire, COULEURS.fond)).toBeGreaterThanOrEqual(
      SEUIL_AA,
    );
    expect(contraste(COULEURS.primaire, COULEURS.payeFond)).toBeGreaterThanOrEqual(
      SEUIL_AA,
    );
  });
});
