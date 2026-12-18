import { describe, expect, it } from "vitest";

import type { TarifLedger } from "@/lib/ledger/types";
import { formatFCFA, formatMontant } from "@/lib/money";

import {
  LIMITE_MESSAGE,
  decouperMessages,
  lienGroupeWhatsApp,
  texteListeCotisations,
  texteListeExceptionnelle,
  type EtatListeCotisation,
  type ParticipantListe,
  type ReglagesListe,
} from "./liste";

const ESPACE = "\u00A0";

const REGLAGES: ReglagesListe = {
  nomAssociation: "APSBEC",
  telephoneTresorier: "+237677000000",
  adresseSite: "gestion.apsbec.org",
};

const TARIFS: TarifLedger[] = [
  { type: "INSCRIPTION", montant: 5_000, dateEffet: d("2020-01-01") },
  { type: "MENSUALITE", montant: 2_000, dateEffet: d("2020-01-01") },
];

function d(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

function etat(
  partiel: Pick<EtatListeCotisation, "nom" | "prenom"> &
    Partial<EtatListeCotisation>,
): EtatListeCotisation {
  return {
    statut: "ACTIF",
    pastille: "A_JOUR",
    montantDu: 0,
    retardMois: 0,
    avanceMois: 0,
    inscriptionAnneePayee: true,
    ...partiel,
  };
}

describe("texteListeCotisations", () => {
  it("reproduit les quatre membres types du cahier des charges", () => {
    const texte = texteListeCotisations(
      [
        etat({
          nom: "Essomba",
          prenom: "Jean",
          pastille: "RETARD",
          montantDu: 11_000,
          retardMois: 3,
          inscriptionAnneePayee: false,
        }),
        etat({
          nom: "Djomo",
          prenom: "Eric",
          pastille: "ALERTE",
          montantDu: 5_000,
          inscriptionAnneePayee: false,
        }),
        etat({
          nom: "Bella",
          prenom: "Marie",
          pastille: "ALERTE",
          montantDu: 2_000,
          retardMois: 1,
        }),
        etat({
          nom: "Abena",
          prenom: "Paul",
          avanceMois: 2,
        }),
        etat({
          nom: "Absent",
          prenom: "Luc",
          statut: "SUSPENDU",
          pastille: "RETARD",
          montantDu: 9_000,
          retardMois: 4,
          inscriptionAnneePayee: false,
        }),
        etat({
          nom: "Parti",
          prenom: "Anne",
          statut: "DEMISSIONNAIRE",
          pastille: "RETARD",
          montantDu: 4_000,
          retardMois: 2,
        }),
      ],
      REGLAGES,
      TARIFS,
      d("2027-03-12"),
    );

    expect(texte).toBe(
      [
        "*APSBEC — État des cotisations*",
        `_Au 12/03/2027 · Inscription 2027 : 5${ESPACE}000 · Mensualité : 2${ESPACE}000${ESPACE}FCFA_`,
        "",
        "✅ 1 à jour · ⚠️ 2 · ❌ 1",
        "",
        "1. ✅ ABENA Paul — à jour · avance 2 mois · Inscr. 2027 ✅",
        `2. ⚠️ BELLA Marie — doit 2${ESPACE}000 · retard 1 mois · Inscr. 2027 ✅`,
        `3. ⚠️ DJOMO Eric — doit 5${ESPACE}000 · à jour des mois · Inscr. 2027 ❌`,
        `4. ❌ ESSOMBA Jean — doit 11${ESPACE}000 · retard 3 mois · Inscr. 2027 ❌`,
        "",
        "_Pour payer : trésorier au +237 677 00 00 00_",
        "_Votre situation : gestion.apsbec.org_",
      ].join("\n"),
    );
    expect(texte).not.toContain("ABSENT");
    expect(texte).not.toContain("PARTI");
  });

  it("omet l'avance quand le membre est simplement à jour", () => {
    const texte = texteListeCotisations(
      [etat({ nom: "Abena", prenom: "Paul" })],
      REGLAGES,
      TARIFS,
      d("2027-03-12"),
    );
    expect(texte).toContain(
      "1. ✅ ABENA Paul — à jour · Inscr. 2027 ✅",
    );
    expect(texte).toContain("_Pour payer : trésorier au +237 677 00 00 00_");
  });

  it("classe NOM puis prénom sans tenir compte des accents", () => {
    const texte = texteListeCotisations(
      [
        etat({ nom: "Ébène", prenom: "Zoé" }),
        etat({ nom: "Ebene", prenom: "Anna" }),
        etat({ nom: "Da", prenom: "Luc" }),
        etat({ nom: "Ça", prenom: "Luc" }),
        etat({ nom: "Âzo", prenom: "Bob", statut: "SUSPENDU" }),
      ],
      REGLAGES,
      TARIFS,
      d("2027-03-12"),
    );
    const noms = texte
      .split("\n")
      .filter((ligne) => /^\d+\. /.test(ligne))
      .map((ligne) => ligne.replace(/^\d+\. ✅ /, "").split(" — ")[0]);

    expect(noms).toEqual(["ÇA Luc", "DA Luc", "EBENE Anna", "ÉBÈNE Zoé"]);
  });

  it("prend l'inscription au 1er janvier et la mensualité du mois de référence", () => {
    const tarifs: TarifLedger[] = [
      { type: "INSCRIPTION", montant: 5_000, dateEffet: d("2027-01-01") },
      { type: "INSCRIPTION", montant: 7_000, dateEffet: d("2028-01-01") },
      { type: "MENSUALITE", montant: 2_000, dateEffet: d("2027-01-01") },
      { type: "MENSUALITE", montant: 2_500, dateEffet: d("2027-04-01") },
    ];
    const mars = texteListeCotisations([], REGLAGES, tarifs, d("2027-03-12"));
    const avril = texteListeCotisations([], REGLAGES, tarifs, d("2027-04-02"));

    expect(mars).toContain(
      `Inscription 2027 : ${formatMontant(5_000)} · Mensualité : ${formatFCFA(2_000)}`,
    );
    expect(avril).toContain(
      `Inscription 2027 : ${formatMontant(5_000)} · Mensualité : ${formatFCFA(2_500)}`,
    );
  });

  it("propose le trésorier sans numéro quand le réglage est vide", () => {
    const texte = texteListeCotisations(
      [],
      { nomAssociation: "APSBEC", telephoneTresorier: null },
      TARIFS,
      d("2027-03-12"),
    );
    expect(texte).toContain("_Pour payer : contactez le trésorier_");
    expect(texte).toContain("_Votre situation : gestion.apsbec.org_");
    expect(texte).toContain("✅ 0 à jour · ⚠️ 0 · ❌ 0");
  });
});

describe("texteListeExceptionnelle", () => {
  const participants: ParticipantListe[] = [
    { id: "eric", nom: "Djomo", prenom: "Eric", statut: "ACTIF" },
    { id: "marie", nom: "Bella", prenom: "Marie", statut: "ACTIF" },
    { id: "paul", nom: "Abena", prenom: "Paul", statut: "ACTIF" },
    { id: "luc", nom: "Absent", prenom: "Luc", statut: "SUSPENDU" },
  ];

  it("reproduit la liste fixe du cahier des charges", () => {
    const texte = texteListeExceptionnelle(
      {
        titre: "Tenue officielle 2027",
        type: "FIXE_CHOISIS",
        montant: 10_000,
        dateLimite: d("2027-03-31"),
        objectif: null,
        nomAssociation: "APSBEC",
      },
      participants,
      [
        { membreId: "paul", montant: 10_000, date: d("2027-03-01") },
        { membreId: "marie", montant: 5_000, date: d("2027-03-12") },
        { membreId: "luc", montant: 10_000, date: d("2027-03-02") },
        { membreId: "eric", montant: 4_000, date: d("2027-04-01") },
      ],
      d("2027-03-12"),
    );

    expect(texte).toBe(
      [
        "*APSBEC — Tenue officielle 2027*",
        `_10${ESPACE}000${ESPACE}FCFA · Date limite : 31/03/2027_`,
        `_Collecté : 15${ESPACE}000 / 30${ESPACE}000${ESPACE}FCFA (50 %)_`,
        "",
        "1. ✅ ABENA Paul — payé",
        `2. 🟡 BELLA Marie — 5${ESPACE}000 / 10${ESPACE}000`,
        `3. ❌ DJOMO Eric — 0 / 10${ESPACE}000`,
      ].join("\n"),
    );
    expect(texte).not.toContain("ABSENT");
  });

  it("liste les contributeurs d'une collecte libre, puis le total", () => {
    const texte = texteListeExceptionnelle(
      {
        titre: "Maillots",
        type: "LIBRE",
        montant: null,
        dateLimite: d("2027-03-31"),
        objectif: 50_000,
        nomAssociation: "APSBEC",
      },
      [
        { id: "paul", nom: "Abena", prenom: "Paul", statut: "ACTIF" },
        { id: "marie", nom: "Bella", prenom: "Marie", statut: "ACTIF" },
        { id: "zambo", nom: "Zambo", prenom: "Luc", statut: "ACTIF" },
        { id: "luc", nom: "Absent", prenom: "Luc", statut: "SUSPENDU" },
      ],
      [
        { membreId: "marie", montant: 5_000, date: d("2027-03-01") },
        { membreId: "paul", montant: 7_000, date: d("2027-03-12") },
        { membreId: "luc", montant: 9_000, date: d("2027-03-01") },
        { membreId: "paul", montant: 1_000, date: d("2027-04-01") },
        { membreId: "marie", montant: 2_000, date: d("2027-02-01"), annule: true },
      ],
      d("2027-03-12"),
    );

    expect(texte).toBe(
      [
        "*APSBEC — Maillots*",
        "_Date limite : 31/03/2027_",
        `_Collecté : 12${ESPACE}000 / 50${ESPACE}000${ESPACE}FCFA (24 %)_`,
        "",
        `1. ABENA Paul — 7${ESPACE}000${ESPACE}FCFA`,
        `2. BELLA Marie — 5${ESPACE}000${ESPACE}FCFA`,
        "",
        `_Total : 12${ESPACE}000${ESPACE}FCFA_`,
      ].join("\n"),
    );
    expect(texte).not.toContain("ZAMBO");
    expect(texte).not.toContain("ABSENT");
  });
});

describe("découpage et lien WhatsApp", () => {
  it("laisse le texte entier sous la limite", () => {
    const texte = texteListeCotisations(
      [etat({ nom: "Abena", prenom: "Paul" })],
      REGLAGES,
      TARIFS,
      d("2027-03-12"),
    );
    expect(texte.length).toBeLessThan(LIMITE_MESSAGE);
    expect(decouperMessages(texte)).toEqual([texte]);
    expect(lienGroupeWhatsApp("Bonjour")).toBe("https://wa.me/?text=Bonjour");
    expect(lienGroupeWhatsApp("a b\n*gras*")).toBe(
      "https://wa.me/?text=a%20b%0A*gras*",
    );
  });

  it("découpe sans couper une ligne et numérote les messages", () => {
    const etats = Array.from({ length: 80 }, (_, index) =>
      etat({
        nom: `Nom${String(index).padStart(3, "0")}`,
        prenom: "Awa",
        pastille: "ALERTE",
        montantDu: 2_000,
        retardMois: 1,
      }),
    );
    const texte = texteListeCotisations(etats, REGLAGES, TARIFS, d("2027-03-12"));
    expect(texte.length).toBeGreaterThan(LIMITE_MESSAGE);

    const messages = decouperMessages(texte);
    expect(messages.length).toBeGreaterThan(1);

    const reconstitue = messages
      .flatMap((message) => message.split("\n").slice(1))
      .join("\n");
    expect(reconstitue).toBe(texte);

    const lignesMembres = texte.split("\n").filter((ligne) => /^\d+\. /.test(ligne));
    expect(lignesMembres).toHaveLength(80);
    for (const ligne of lignesMembres) {
      const contenus = messages.filter((message) => message.split("\n").includes(ligne));
      expect(contenus).toHaveLength(1);
    }

    messages.forEach((message, index) => {
      expect(message.startsWith(`_(${index + 1}/${messages.length})_`)).toBe(true);
      const corps = message.split("\n").slice(1);
      if (message.length > LIMITE_MESSAGE) {
        expect(corps).toHaveLength(1);
      } else {
        expect(message.length).toBeLessThanOrEqual(LIMITE_MESSAGE);
      }
    });
  });

  it("génère 200 membres en moins de 500 ms", () => {
    const etats = Array.from({ length: 200 }, (_, index) =>
      etat({
        nom: `Nom${String(index).padStart(3, "0")}é`,
        prenom: index % 2 === 0 ? "Awa" : "Zoé",
        pastille: index % 3 === 0 ? "A_JOUR" : index % 3 === 1 ? "ALERTE" : "RETARD",
        montantDu: (index % 3) * 2_000,
        retardMois: index % 3 === 2 ? 3 : 0,
        avanceMois: index % 3 === 0 ? 1 : 0,
        inscriptionAnneePayee: index % 2 === 0,
      }),
    );

    const debut = performance.now();
    const texte = texteListeCotisations(etats, REGLAGES, TARIFS, d("2027-03-12"));
    const messages = decouperMessages(texte);
    const duree = performance.now() - debut;

    expect(texte.split("\n").filter((ligne) => /^\d+\. /.test(ligne))).toHaveLength(200);
    expect(messages.length).toBeGreaterThan(1);
    expect(duree).toBeLessThan(500);
    expect(texte.startsWith("*APSBEC — État des cotisations*")).toBe(true);
    expect(texte).toContain("_Votre situation : gestion.apsbec.org_");
  });
});
