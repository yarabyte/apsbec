import { describe, expect, it } from "vitest";

import { etat, imputer, type EntreeLedger, type EtatLedger } from "@/lib/ledger";
import { formatMontant } from "@/lib/money";

import {
  lienWhatsApp,
  texteAnnulation,
  texteRecu,
  texteRecuExceptionnel,
} from "./recu";

const ESPACE = "\u00A0";

const REGLAGES = { jourLimite: 10, seuilRetardMois: 2 };
const TARIFS = [
  { type: "INSCRIPTION" as const, montant: 5_000, dateEffet: d("2020-01-01") },
  { type: "MENSUALITE" as const, montant: 2_000, dateEffet: d("2020-01-01") },
];

function d(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

function casA(): EntreeLedger {
  return {
    membre: {
      dateDemande: d("2026-01-01"),
      moisAdhesion: d("2026-01-01"),
      moisDemission: null,
      soldeOuverture: 0,
      estNouveau: false,
    },
    suspensions: [],
    versements: [
      {
        id: "p2026",
        date: d("2026-01-15"),
        createdAt: d("2026-01-15"),
        montant: 29_000,
      },
      {
        id: "mars",
        date: d("2027-03-05"),
        createdAt: d("2027-03-05"),
        montant: 10_000,
      },
    ],
    tarifs: TARIFS,
    reglages: REGLAGES,
  };
}

function etatMinimal(partiel: Partial<EtatLedger> = {}): EtatLedger {
  return {
    montantDu: 0,
    retardMois: 0,
    avanceMois: 0,
    avancePartielle: 0,
    inscriptionAnneePayee: true,
    pastille: "A_JOUR",
    grille: [],
    ...partiel,
  };
}

describe("texteRecu", () => {
  it("reproduit le reçu du cas A", () => {
    const source = casA();
    const resultat = imputer(source);
    const situation = etat({ ...source, dateRef: d("2027-03-05") });
    const imputations = resultat.imputations.filter(
      (ligne) => ligne.versementId === "mars",
    );

    const avecEcheances = texteRecu({
      numero: "2027-0042",
      membre: { nom: "Abena", prenom: "Paul" },
      date: d("2027-03-05"),
      mode: "ESPECES",
      reference: null,
      montant: 10_000,
      imputations,
      echeances: resultat.echeances,
      etatApres: situation,
      tresorier: "NKOLO Jean",
      jourLimite: 10,
    });
    const avecGrille = texteRecu({
      numero: "2027-0042",
      membre: { nom: "Abena", prenom: "Paul" },
      date: d("2027-03-05"),
      mode: "ESPECES",
      reference: null,
      montant: 10_000,
      imputations,
      etatApres: situation,
      tresorier: "NKOLO Jean",
      jourLimite: 10,
    });

    const attendu = [
      "*APSBEC — Reçu n° 2027-0042*",
      "Membre : ABENA Paul",
      "Date : 05/03/2027 · Espèces",
      `Montant reçu : *10${ESPACE}000${ESPACE}FCFA*`,
      "",
      "Réparti sur :",
      `• Inscription 2027 : 5${ESPACE}000`,
      `• Janvier 2027 : 2${ESPACE}000`,
      `• Février 2027 : 2${ESPACE}000`,
      `• Mars 2027 : 1${ESPACE}000 (reste 1${ESPACE}000 avant le 10/03)`,
      "",
      "Situation : ✅ à jour",
      "Trésorier : NKOLO Jean",
      "Merci pour votre engagement !",
    ].join("\n");

    expect(avecEcheances).toBe(attendu);
    expect(avecGrille).toBe(attendu);
    expect(formatMontant(1_000)).toBe(`1${ESPACE}000`);
  });

  it("nomme le solde d'ouverture et la référence Mobile Money", () => {
    const ouverture = texteRecu({
      numero: "2027-0003",
      membre: { nom: "Bella", prenom: "Marie" },
      date: d("2027-01-20"),
      mode: "MOBILE_MONEY",
      reference: "OM123456",
      montant: 6_000,
      imputations: [
        {
          versementId: "v",
          cleEcheance: "ouverture",
          type: "OUVERTURE",
          annee: null,
          mois: null,
          montant: 6_000,
        },
      ],
      etatApres: etatMinimal(),
      tresorier: "NKOLO Jean",
      jourLimite: 10,
    });

    expect(ouverture).toContain("Date : 20/01/2027 · Mobile Money · réf. OM123456");
    expect(ouverture).toContain(`• Solde d'ouverture : 6${ESPACE}000`);
    expect(ouverture).not.toContain("reste");
  });
});

describe("texteRecuExceptionnel", () => {
  it("cible la cotisation sans répartir sur les mensualités", () => {
    const texte = texteRecuExceptionnel({
      numero: "2027-0043",
      membre: { nom: "Abena", prenom: "Paul" },
      date: d("2027-03-05"),
      mode: "ESPECES",
      reference: null,
      montant: 5_000,
      titre: "Tenue officielle 2027",
      verse: 5_000,
      montantFixe: 10_000,
      tresorier: "NKOLO Jean",
    });

    expect(texte).toBe(
      [
        "*APSBEC — Reçu n° 2027-0043*",
        "Membre : ABENA Paul",
        "Date : 05/03/2027 · Espèces",
        `Montant reçu : *5${ESPACE}000${ESPACE}FCFA*`,
        "",
        `Pour : Tenue officielle 2027 — payé 5${ESPACE}000 / 10${ESPACE}000`,
        "Trésorier : NKOLO Jean",
        "Merci pour votre engagement !",
      ].join("\n"),
    );
    expect(texte).not.toContain("Réparti sur");
    expect(texte).not.toContain("Situation");
  });

  it("omet le plafond pour une collecte libre", () => {
    const texte = texteRecuExceptionnel({
      numero: "2027-0044",
      membre: { nom: "Bella", prenom: "Marie" },
      date: d("2027-03-05"),
      mode: "MOBILE_MONEY",
      reference: "OM1",
      montant: 3_000,
      titre: "Soutien",
      verse: 3_000,
      montantFixe: null,
      tresorier: "NKOLO Jean",
    });
    expect(texte).toContain(`Pour : Soutien — payé 3${ESPACE}000`);
    expect(texte).not.toContain(`payé 3${ESPACE}000 /`);
    expect(texte).toContain("réf. OM1");
  });
});

describe("texteAnnulation", () => {
  it("cite le numéro du reçu et le motif", () => {
    const texte = texteAnnulation(
      {
        numero: "2027-0042",
        membre: { nom: "Abena", prenom: "Paul" },
        date: d("2027-03-05"),
        montant: 10_000,
      },
      "saisie en double",
    );

    expect(texte).toContain("*APSBEC — Annulation du reçu n° 2027-0042*");
    expect(texte).toContain("Membre : ABENA Paul");
    expect(texte).toContain("Motif : saisie en double");
    expect(texte).toContain(`*10${ESPACE}000${ESPACE}FCFA*`);
  });
});

describe("lienWhatsApp", () => {
  it("ouvre wa.me sans le signe plus, avec le texte encodé", () => {
    expect(lienWhatsApp("+237 6 99 00 11 22", "Bonjour APSBEC")).toBe(
      "https://wa.me/237699001122?text=Bonjour%20APSBEC",
    );
    expect(lienWhatsApp("+237699001122", "a\nb")).toBe(
      "https://wa.me/237699001122?text=a%0Ab",
    );
  });
});
