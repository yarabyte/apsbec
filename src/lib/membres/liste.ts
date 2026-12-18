import type { Pastille } from "@/lib/ledger/types";

export const FILTRES_MEMBRE = [
  "tous",
  "actifs",
  "a-jour",
  "alerte",
  "retard",
  "suspendus",
  "demissionnaires",
] as const;

export type FiltreMembre = (typeof FILTRES_MEMBRE)[number];

export type StatutListe = "ACTIF" | "SUSPENDU" | "DEMISSIONNAIRE";

export type LigneListe = {
  id: string;
  nom: string;
  prenom: string;
  telephone: string;
  /** Affichage (+237 …), distinct du numéro normalisé pour la recherche. */
  telephoneAffiche: string;
  statut: StatutListe;
  pastille: Pastille;
  montantDu: string;
};

export const PASTILLES: Record<Pastille, { emoji: string; libelle: string }> = {
  A_JOUR: { emoji: "✅", libelle: "À jour" },
  ALERTE: { emoji: "⚠️", libelle: "Alerte" },
  RETARD: { emoji: "❌", libelle: "En retard" },
};

export const PUCES_FILTRE: {
  id: Exclude<FiltreMembre, "actifs">;
  libelle: string;
  aria: string;
  pastille?: Pastille;
}[] = [
  { id: "tous", libelle: "Tous", aria: "Tous les membres" },
  { id: "a-jour", libelle: "À jour", aria: "À jour", pastille: "A_JOUR" },
  { id: "alerte", libelle: "Alerte", aria: "Alerte", pastille: "ALERTE" },
  { id: "retard", libelle: "En retard", aria: "En retard", pastille: "RETARD" },
  { id: "suspendus", libelle: "Suspendus", aria: "Suspendus" },
  { id: "demissionnaires", libelle: "Démis.", aria: "Démissionnaires" },
];

export function lireFiltre(valeur: string | undefined): FiltreMembre {
  if (valeur && (FILTRES_MEMBRE as readonly string[]).includes(valeur)) {
    return valeur as FiltreMembre;
  }
  return "tous";
}

export function nomAffiche(nom: string, prenom: string): string {
  return `${nom.trim().toLocaleUpperCase("fr-FR")} ${capitale(prenom)}`.trim();
}

function capitale(valeur: string): string {
  return valeur
    .trim()
    .split(/(\s+|-)/)
    .map((morceau) => {
      if (morceau === "-" || morceau.trim() === "") return morceau;
      return (
        morceau.charAt(0).toLocaleUpperCase("fr-FR") + morceau.slice(1)
      );
    })
    .join("");
}

function normaliser(valeur: string): string {
  return valeur
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("fr-FR");
}

export function comparerNoms(
  a: { nom: string; prenom: string },
  b: { nom: string; prenom: string },
): number {
  const nom = a.nom.localeCompare(b.nom, "fr", { sensitivity: "base" });
  if (nom !== 0) return nom;
  return a.prenom.localeCompare(b.prenom, "fr", { sensitivity: "base" });
}

/** Les pastilles ne comptent que les actifs : elles correspondent aux compteurs de l'accueil. */
export function correspondFiltre(
  filtre: FiltreMembre,
  membre: { statut: StatutListe; pastille: Pastille },
): boolean {
  switch (filtre) {
    case "tous":
      return true;
    case "actifs":
      return membre.statut === "ACTIF";
    case "a-jour":
      return membre.statut === "ACTIF" && membre.pastille === "A_JOUR";
    case "alerte":
      return membre.statut === "ACTIF" && membre.pastille === "ALERTE";
    case "retard":
      return membre.statut === "ACTIF" && membre.pastille === "RETARD";
    case "suspendus":
      return membre.statut === "SUSPENDU";
    case "demissionnaires":
      return membre.statut === "DEMISSIONNAIRE";
  }
}

export function correspondRecherche(
  membre: { nom: string; prenom: string; telephone: string },
  recherche: string,
): boolean {
  const terme = recherche.trim();
  if (terme.length < 2) return true;

  const q = normaliser(terme);
  if (normaliser(membre.nom).includes(q) || normaliser(membre.prenom).includes(q)) {
    return true;
  }

  const chiffres = terme.replace(/\D/g, "");
  if (chiffres.length < 2) return false;
  return membre.telephone.replace(/\D/g, "").includes(chiffres);
}

export function filtrerLignes(
  lignes: LigneListe[],
  filtre: FiltreMembre,
  recherche: string,
): LigneListe[] {
  return lignes.filter(
    (ligne) =>
      correspondFiltre(filtre, ligne) && correspondRecherche(ligne, recherche),
  );
}

export function libelleCompte(nombre: number): string {
  return nombre === 1 ? "1 membre" : `${nombre} membres`;
}

export function libelleFiltre(filtre: FiltreMembre): string {
  switch (filtre) {
    case "tous":
      return "Tous les membres";
    case "actifs":
      return "Membres actifs";
    case "a-jour":
      return "Membres à jour";
    case "alerte":
      return "Membres en alerte";
    case "retard":
      return "Membres en retard";
    case "suspendus":
      return "Membres suspendus";
    case "demissionnaires":
      return "Démissionnaires";
  }
}
