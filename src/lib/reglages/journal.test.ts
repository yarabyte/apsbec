import { describe, expect, it } from "vitest";

import {
  actionJournalDemandee,
  libelleCompteJournal,
  libelleAction,
  lienJournal,
  lirePageJournal,
  resumeJournal,
} from "@/lib/reglages/journal";

describe("journal d'audit", () => {
  it("filtre les actions connues et la page", () => {
    expect(actionJournalDemandee("TARIF_AJOUTE")).toBe("TARIF_AJOUTE");
    expect(actionJournalDemandee("INCONNUE")).toBeNull();
    expect(actionJournalDemandee("")).toBeNull();
    expect(lirePageJournal("3")).toBe(3);
    expect(lirePageJournal("0")).toBe(1);
    expect(lirePageJournal("abc")).toBe(1);
    expect(lienJournal({ action: "VERSEMENT_ANNULE", q: "Abena", page: 2 })).toBe(
      "/reglages/journal?action=VERSEMENT_ANNULE&q=Abena&page=2",
    );
    expect(libelleAction("DEPENSE_REJETEE")).toBe("Dépense rejetée");
    expect(libelleCompteJournal(0)).toBe("Aucune entrée");
    expect(libelleCompteJournal(1)).toBe("1 entrée");
  });

  it("résume un tarif et un rôle", () => {
    expect(
      resumeJournal("TARIF_AJOUTE", {
        type: "MENSUALITE",
        montant: 2500,
        dateEffet: "2027-04-01",
      }),
    ).toBe("Mensualité · 2\u00A0500\u00A0FCFA · à partir d'Avril 2027");
    expect(resumeJournal("ROLE_MODIFIE", { role: "TRESORIER", attribuer: true })).toBe(
      "Trésorier attribué",
    );
    expect(resumeJournal("ROLE_MODIFIE", { role: "ADMIN", attribuer: false })).toBe(
      "Admin retiré",
    );
  });
});
