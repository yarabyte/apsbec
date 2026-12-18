import { describe, expect, it } from "vitest";

import { textePinProvisoire } from "@/lib/whatsapp/pin";
import { lienWhatsApp } from "@/lib/whatsapp/recu";

describe("texte du PIN provisoire", () => {
  it("contient le code une fois et prépare WhatsApp", () => {
    const texte = textePinProvisoire({
      prenom: "Paul",
      pin: "004281",
      nomAssociation: "APSBEC",
    });
    expect(texte).toBe(
      [
        "*APSBEC — Code provisoire*",
        "Bonjour Paul,",
        "Votre code de connexion est *004281*.",
        "Il remplace l'ancien code.",
        "Connectez-vous, puis changez-le dès que possible.",
      ].join("\n"),
    );
    expect(texte.match(/004281/g)).toHaveLength(1);
    expect(lienWhatsApp("+237 6 99 00 11 22", texte)).toBe(
      `https://wa.me/237699001122?text=${encodeURIComponent(texte)}`,
    );
  });
});
