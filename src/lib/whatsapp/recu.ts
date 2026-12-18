import type { EcheanceAvecReste, EtatLedger, ImputationLedger } from "@/lib/ledger/types";
import { formatDate } from "@/lib/dates";
import { PASTILLES, nomAffiche } from "@/lib/membres/liste";
import { moisLibelle } from "@/lib/membres/mois";
import { libelleMode, libelleSituation } from "@/lib/membres/textes";
import { formatFCFA, formatMontant } from "@/lib/money";
import { normalizePhone } from "@/lib/phone";

export type MembreRecu = {
  nom: string;
  prenom: string;
};

export type DonneesRepartition = {
  montant: number;
  imputations: ImputationLedger[];
  etatApres: EtatLedger;
  jourLimite: number;
  echeances?: EcheanceAvecReste[];
};

export type DonneesRecu = DonneesRepartition & {
  numero: string;
  membre: MembreRecu;
  date: Date;
  mode: "ESPECES" | "MOBILE_MONEY";
  reference: string | null;
  tresorier: string;
  nomAssociation?: string;
};

export type VersementAnnule = {
  numero: string;
  membre: MembreRecu;
  date: Date;
  montant: number;
  nomAssociation?: string;
};

function nomAssociation(valeur: string | undefined): string {
  const propre = valeur?.trim();
  return propre ? propre : "APSBEC";
}

function jourLimiteDuMois(annee: number, mois: number, jourLimite: number): string {
  const dernier = new Date(Date.UTC(annee, mois, 0)).getUTCDate();
  const jour = Math.min(Math.max(jourLimite, 1), dernier);
  const jj = jour.toString().padStart(2, "0");
  const mm = mois.toString().padStart(2, "0");
  return `${jj}/${mm}`;
}

function libelleEcheance(ligne: ImputationLedger): string {
  if (ligne.type === "OUVERTURE") return "Solde d'ouverture";
  if (ligne.type === "INSCRIPTION") return `Inscription ${ligne.annee ?? ""}`.trim();
  if (ligne.annee === null || ligne.mois === null) return "Mensualité";
  return `${moisLibelle(ligne.mois)} ${ligne.annee}`;
}

function resteMensualite(
  ligne: ImputationLedger,
  donnees: DonneesRepartition,
): number | null {
  if (ligne.type !== "MENSUALITE" || ligne.mois === null) return null;

  const echeance = donnees.echeances?.find(
    (item) =>
      item.type === "MENSUALITE" &&
      item.annee === ligne.annee &&
      item.mois === ligne.mois,
  );
  if (echeance) return echeance.reste;

  const cellule = donnees.etatApres.grille.find(
    (item) => item.annee === ligne.annee && item.mois === ligne.mois,
  );
  return cellule ? cellule.reste : null;
}

function ligneImputation(ligne: ImputationLedger, donnees: DonneesRepartition): string {
  let complement = "";
  const reste = resteMensualite(ligne, donnees);
  if (
    ligne.type === "MENSUALITE" &&
    reste !== null &&
    reste > 0 &&
    ligne.annee !== null &&
    ligne.mois !== null
  ) {
    const echeance = jourLimiteDuMois(ligne.annee, ligne.mois, donnees.jourLimite);
    complement = ` (reste ${formatMontant(reste)} avant le ${echeance})`;
  }

  return `• ${libelleEcheance(ligne)} : ${formatMontant(ligne.montant)}${complement}`;
}

export function ligneSituation(etat: EtatLedger): string {
  const emoji = PASTILLES[etat.pastille].emoji;
  if (
    etat.pastille === "A_JOUR" &&
    etat.avanceMois === 0 &&
    etat.avancePartielle === 0
  ) {
    return `Situation : ${emoji} à jour`;
  }

  const detail = libelleSituation(etat);
  const minuscule = detail.charAt(0).toLocaleLowerCase("fr-FR") + detail.slice(1);
  if (etat.pastille === "A_JOUR") {
    return `Situation : ${emoji} à jour · ${minuscule}`;
  }
  return `Situation : ${emoji} ${minuscule}`;
}

export function texteRepartition(donnees: DonneesRepartition): string {
  const lignes = donnees.imputations.map((ligne) => ligneImputation(ligne, donnees));
  const impute = donnees.imputations.reduce((somme, ligne) => somme + ligne.montant, 0);
  const nonAffecte = donnees.montant - impute;
  if (nonAffecte > 0) {
    lignes.push(`• Non affecté : ${formatMontant(nonAffecte)}`);
  }

  return ["Réparti sur :", ...lignes, "", ligneSituation(donnees.etatApres)].join("\n");
}

type PaiementRecu = {
  date: Date;
  mode: "ESPECES" | "MOBILE_MONEY";
  reference: string | null;
};

export type DonneesRecuExceptionnel = PaiementRecu & {
  numero: string;
  membre: MembreRecu;
  montant: number;
  titre: string;
  verse: number;
  montantFixe: number | null;
  tresorier: string;
  nomAssociation?: string;
};

export function ligneExceptionnelle(
  titre: string,
  verse: number,
  montantFixe: number | null,
): string {
  const paye =
    montantFixe === null
      ? `payé ${formatMontant(verse)}`
      : `payé ${formatMontant(verse)} / ${formatMontant(montantFixe)}`;
  return `Pour : ${titre.trim()} — ${paye}`;
}

function ligneDate(donnees: PaiementRecu): string {
  const base = `Date : ${formatDate(donnees.date)} · ${libelleMode(donnees.mode)}`;
  if (donnees.mode === "MOBILE_MONEY" && donnees.reference) {
    return `${base} · réf. ${donnees.reference}`;
  }
  return base;
}

export function texteRecu(donnees: DonneesRecu): string {
  const association = nomAssociation(donnees.nomAssociation);
  return [
    `*${association} — Reçu n° ${donnees.numero}*`,
    `Membre : ${nomAffiche(donnees.membre.nom, donnees.membre.prenom)}`,
    ligneDate(donnees),
    `Montant reçu : *${formatFCFA(donnees.montant)}*`,
    "",
    texteRepartition(donnees),
    `Trésorier : ${donnees.tresorier.trim()}`,
    "Merci pour votre engagement !",
  ].join("\n");
}

export function texteRecuExceptionnel(donnees: DonneesRecuExceptionnel): string {
  const association = nomAssociation(donnees.nomAssociation);
  return [
    `*${association} — Reçu n° ${donnees.numero}*`,
    `Membre : ${nomAffiche(donnees.membre.nom, donnees.membre.prenom)}`,
    ligneDate(donnees),
    `Montant reçu : *${formatFCFA(donnees.montant)}*`,
    "",
    ligneExceptionnelle(donnees.titre, donnees.verse, donnees.montantFixe),
    `Trésorier : ${donnees.tresorier.trim()}`,
    "Merci pour votre engagement !",
  ].join("\n");
}

export function texteAnnulation(versement: VersementAnnule, motif: string): string {
  const association = nomAssociation(versement.nomAssociation);
  return [
    `*${association} — Annulation du reçu n° ${versement.numero}*`,
    `Membre : ${nomAffiche(versement.membre.nom, versement.membre.prenom)}`,
    `Reçu du ${formatDate(versement.date)} · *${formatFCFA(versement.montant)}*`,
    `Motif : ${motif.trim()}`,
    "",
    "Ce versement est annulé et n'est plus compté.",
  ].join("\n");
}

export function lienWhatsApp(telephone: string, texte: string): string {
  const numero = normalizePhone(telephone).slice(1);
  return `https://wa.me/${numero}?text=${encodeURIComponent(texte)}`;
}
