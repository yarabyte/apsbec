import { describe, expect, it } from "vitest";

import {
  messageInvitation,
  urlInscription,
} from "@/lib/reglages/invitation";
import { lienGroupeWhatsApp } from "@/lib/whatsapp/liste";

describe("lien d'inscription", () => {
  it("construit l'URL et le message d'invitation", () => {
    const url = urlInscription("https://gestion.apsbec.org/");
    expect(url).toBe("https://gestion.apsbec.org/inscription");
    const message = messageInvitation("APSBEC", url);
    expect(message).toBe(
      [
        "*APSBEC — Inscription*",
        "Bonjour, vous êtes invité à rejoindre l'association.",
        "Ouvrez ce lien pour remplir le formulaire :",
        "https://gestion.apsbec.org/inscription",
      ].join("\n"),
    );
    expect(lienGroupeWhatsApp(message)).toContain("https://wa.me/?text=");
    expect(decodeURIComponent(lienGroupeWhatsApp(message))).toContain(url);
  });
});
