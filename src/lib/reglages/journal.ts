import { formatFCFA } from "@/lib/money";
import { moisLabel, parseIsoDate } from "@/lib/dates";
import { LIBELLES_ROLE, estRoleGerable } from "@/lib/reglages/roles";

export const TAILLE_PAGE_JOURNAL = 50;

export const ACTIONS_JOURNAL = [
  { id: "INSCRIPTION_VALIDEE", libelle: "Inscription validée" },
  { id: "INSCRIPTION_REFUSEE", libelle: "Inscription refusée" },
  { id: "VERSEMENT_ENREGISTRE", libelle: "Versement" },
  { id: "VERSEMENT_ANNULE", libelle: "Annulation de versement" },
  { id: "SUSPENSION_CREEE", libelle: "Suspension" },
  { id: "MEMBRE_REACTIVE", libelle: "Réactivation" },
  { id: "MEMBRE_DEMISSIONNAIRE", libelle: "Démission" },
  { id: "SOLDE_OUVERTURE", libelle: "Solde d'ouverture" },
  { id: "SOLDE_OUVERTURE_DEVERROUILLE", libelle: "Solde d'ouverture modifié" },
  { id: "PIN_REINITIALISE", libelle: "PIN réinitialisé" },
  { id: "IDENTITE_MODIFIEE", libelle: "Identité modifiée" },
  { id: "DEPENSE_VALIDEE", libelle: "Dépense validée" },
  { id: "DEPENSE_REJETEE", libelle: "Dépense rejetée" },
  { id: "TARIF_AJOUTE", libelle: "Tarif ajouté" },
  { id: "REGLAGE_PAIEMENT", libelle: "Réglage de paiement" },
  { id: "REGLAGE_CAISSE", libelle: "Solde initial de caisse" },
  { id: "CATEGORIE_AJOUTEE", libelle: "Catégorie ajoutée" },
  { id: "CATEGORIE_MODIFIEE", libelle: "Catégorie modifiée" },
  { id: "CATEGORIE_SUPPRIMEE", libelle: "Catégorie supprimée" },
  { id: "ROLE_MODIFIE", libelle: "Rôle modifié" },
] as const;

const LIBELLES = new Map(ACTIONS_JOURNAL.map((action) => [action.id, action.libelle]));

export function libelleAction(action: string): string {
  return LIBELLES.get(action as (typeof ACTIONS_JOURNAL)[number]["id"]) ?? action;
}

export function actionJournalDemandee(valeur: string): string | null {
  const propre = valeur.trim();
  if (!propre) return null;
  return LIBELLES.has(propre as (typeof ACTIONS_JOURNAL)[number]["id"])
    ? propre
    : null;
}

export function lirePageJournal(valeur: string): number {
  if (!/^\d+$/.test(valeur.trim())) return 1;
  const page = Number(valeur);
  if (!Number.isSafeInteger(page) || page < 1) return 1;
  return page;
}

export function lienJournal(params: {
  action?: string;
  q?: string;
  page?: number;
}): string {
  const search = new URLSearchParams();
  if (params.action) search.set("action", params.action);
  if (params.q) search.set("q", params.q);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const texte = search.toString();
  return texte ? `/reglages/journal?${texte}` : "/reglages/journal";
}

export function libelleCompteJournal(total: number): string {
  if (total === 0) return "Aucune entrée";
  if (total === 1) return "1 entrée";
  const groupes = total.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  return `${groupes} entrées`;
}

function lireObjet(details: unknown): Record<string, unknown> {
  if (details && typeof details === "object" && !Array.isArray(details)) {
    return details as Record<string, unknown>;
  }
  return {};
}

function texte(valeur: unknown): string | null {
  if (typeof valeur === "string" && valeur.trim()) return valeur.trim();
  return null;
}

function entier(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isInteger(valeur)) return valeur;
  return null;
}

function montant(valeur: unknown): string | null {
  const nombre = entier(valeur);
  if (nombre === null) return null;
  return formatFCFA(nombre);
}

function libelleTypeTarif(valeur: unknown): string {
  if (valeur === "INSCRIPTION") return "Inscription";
  if (valeur === "MENSUALITE") return "Mensualité";
  return "Tarif";
}

export function resumeJournal(action: string, details: unknown): string {
  const objet = lireObjet(details);

  if (action === "TARIF_AJOUTE") {
    const date = texte(objet.dateEffet);
    const mois = date ? parseIsoDate(date) : null;
    const somme = montant(objet.montant);
    const quand = mois ? moisLabel(mois) : date;
    const depart = quand
      ? /^[aeiouéèêàâîïôûùh]/i.test(quand)
        ? `à partir d'${quand}`
        : `à partir de ${quand}`
      : null;
    return [libelleTypeTarif(objet.type), somme, depart].filter(Boolean).join(" · ");
  }

  if (action === "REGLAGE_PAIEMENT") {
    const apres = lireObjet(objet.apres);
    const jour = entier(apres.jourLimite);
    const seuil = entier(apres.seuilRetardMois);
    const telephone = texte(apres.telephoneTresorier);
    return [
      jour === null ? null : `Jour limite ${jour}`,
      seuil === null ? null : `Seuil ${seuil} mois`,
      telephone,
    ]
      .filter(Boolean)
      .join(" · ");
  }

  if (action === "REGLAGE_CAISSE") {
    const avant = montant(objet.avant);
    const apres = montant(objet.apres);
    const motif = texte(objet.motif);
    const solde =
      avant && apres ? `${avant} → ${apres}` : (apres ?? avant);
    return [solde, motif].filter(Boolean).join(" · ");
  }

  if (
    action === "CATEGORIE_AJOUTEE" ||
    action === "CATEGORIE_MODIFIEE" ||
    action === "CATEGORIE_SUPPRIMEE"
  ) {
    const nom = texte(objet.nom);
    if (action === "CATEGORIE_MODIFIEE" && typeof objet.actif === "boolean") {
      return [nom, objet.actif ? "activée" : "désactivée"]
        .filter(Boolean)
        .join(" · ");
    }
    if (action === "CATEGORIE_MODIFIEE" && typeof objet.avant === "string") {
      const avant = texte(objet.avant);
      return avant && nom ? `${avant} → ${nom}` : (nom ?? "");
    }
    return nom ?? "";
  }

  if (action === "ROLE_MODIFIE") {
    const role = texte(objet.role);
    const libelle = role && estRoleGerable(role) ? LIBELLES_ROLE[role] : role;
    if (!libelle) return "";
    return objet.attribuer === false ? `${libelle} retiré` : `${libelle} attribué`;
  }

  if (action === "VERSEMENT_ENREGISTRE" || action === "VERSEMENT_ANNULE") {
    return [montant(objet.montant), texte(objet.numeroRecu), texte(objet.motif)]
      .filter(Boolean)
      .join(" · ");
  }

  if (action === "SOLDE_OUVERTURE" || action === "SOLDE_OUVERTURE_DEVERROUILLE") {
    const avant = montant(objet.avant);
    const apres = montant(objet.apres);
    const solde = avant && apres ? `${avant} → ${apres}` : (apres ?? avant);
    return [solde, texte(objet.motif)].filter(Boolean).join(" · ");
  }

  if (action === "DEPENSE_VALIDEE" || action === "DEPENSE_REJETEE") {
    return [montant(objet.montant), texte(objet.motif)].filter(Boolean).join(" · ");
  }

  return texte(objet.motif) ?? "";
}
