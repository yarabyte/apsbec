import { describe, expect, it } from "vitest";

import {
  correspondRecherche,
  filtrerLignes,
  lireFiltre,
  nomAffiche,
  type LigneListe,
} from "@/lib/membres/liste";

function ligne(partiel: Partial<LigneListe> & Pick<LigneListe, "id" | "nom">): LigneListe {
  return {
    prenom: "Paul",
    telephone: "+237677000000",
    telephoneAffiche: "+237 677 00 00 00",
    statut: "ACTIF",
    pastille: "A_JOUR",
    montantDu: "0\u00A0FCFA",
    ...partiel,
  };
}

describe("nomAffiche", () => {
  it("met le nom en capitales et le prénom avec une capitale", () => {
    expect(nomAffiche("abena", "paul")).toBe("ABENA Paul");
    expect(nomAffiche("bella", "marie claire")).toBe("BELLA Marie Claire");
    expect(nomAffiche("ndongo", "jean-pierre")).toBe("NDONGO Jean-Pierre");
  });
});

describe("recherche et filtres", () => {
  const lignes = [
    ligne({ id: "1", nom: "Abena", prenom: "Paul", telephone: "+237677111111" }),
    ligne({
      id: "2",
      nom: "Bélla",
      prenom: "Marie",
      telephone: "+237699222222",
      pastille: "RETARD",
    }),
    ligne({
      id: "3",
      nom: "Essomba",
      prenom: "Jean",
      statut: "SUSPENDU",
      pastille: "ALERTE",
    }),
    ligne({
      id: "4",
      nom: "Fouda",
      prenom: "Anne",
      statut: "DEMISSIONNAIRE",
      pastille: "RETARD",
    }),
  ];

  it("attend deux caractères", () => {
    expect(correspondRecherche(lignes[0]!, "p")).toBe(true);
    expect(filtrerLignes(lignes, "tous", "p")).toHaveLength(4);
  });

  it("cherche le nom, le prénom et le numéro sans tenir compte des accents", () => {
    expect(filtrerLignes(lignes, "tous", "bel").map((ligne) => ligne.id)).toEqual([
      "2",
    ]);
    expect(filtrerLignes(lignes, "tous", "mar").map((ligne) => ligne.id)).toEqual([
      "2",
    ]);
    expect(filtrerLignes(lignes, "tous", "699").map((ligne) => ligne.id)).toEqual([
      "2",
    ]);
  });

  it("limite les pastilles aux actifs", () => {
    expect(filtrerLignes(lignes, "retard", "").map((ligne) => ligne.id)).toEqual([
      "2",
    ]);
    expect(filtrerLignes(lignes, "suspendus", "").map((ligne) => ligne.id)).toEqual([
      "3",
    ]);
    expect(
      filtrerLignes(lignes, "demissionnaires", "").map((ligne) => ligne.id),
    ).toEqual(["4"]);
  });

  it("ignore un filtre inconnu", () => {
    expect(lireFiltre("autre")).toBe("tous");
    expect(lireFiltre("actifs")).toBe("actifs");
  });
});
