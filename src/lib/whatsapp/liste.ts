import { pourcentCollecte } from "@/lib/exceptionnelles/calcul";
import { tarifEnVigueur } from "@/lib/ledger";
import type { Pastille, TarifLedger } from "@/lib/ledger/types";
import { formatDate, toIsoDate } from "@/lib/dates";
import { PASTILLES, comparerNoms, nomAffiche } from "@/lib/membres/liste";
import { formatFCFA, formatMontant } from "@/lib/money";
import { formatPhone } from "@/lib/phone";

export const LIMITE_MESSAGE = 4_000;
export const ADRESSE_SITE = "gestion.apsbec.org";

const RESERVE_PREFIXE = "_(9999/9999)_\n".length;

export type EtatListeCotisation = {
  nom: string;
  prenom: string;
  statut: string;
  pastille: Pastille;
  montantDu: number;
  retardMois: number;
  avanceMois: number;
  inscriptionAnneePayee: boolean;
};

export type ReglagesListe = {
  nomAssociation?: string | null;
  telephoneTresorier?: string | null;
  adresseSite?: string | null;
};

export type TypeCotisationListe = "FIXE_TOUS" | "FIXE_CHOISIS" | "LIBRE";

export type CotisationListe = {
  titre: string;
  type: TypeCotisationListe;
  montant: number | null;
  dateLimite: Date | null;
  objectif: number | null;
  nomAssociation?: string | null;
};

export type ParticipantListe = {
  id: string;
  nom: string;
  prenom: string;
  statut: string;
};

export type VersementListe = {
  membreId: string;
  montant: number;
  date: Date;
  annule?: boolean;
};

function textePropre(valeur: string): string {
  return valeur
    .replace(/[\r\n*_]+/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();
}

function associationDe(valeur: string | null | undefined): string {
  return textePropre(valeur ?? "") || "APSBEC";
}

function anneeDe(dateRef: Date): number {
  return Number(formatDate(dateRef).slice(-4));
}

function janvier(annee: number): Date {
  return new Date(Date.UTC(annee, 0, 1));
}

function adresseDe(valeur: string | null | undefined): string {
  const brut = textePropre(valeur ?? "").replace(/^https?:\/\//i, "").replace(/\/$/, "");
  return brut || ADRESSE_SITE;
}

function telephoneDe(valeur: string | null | undefined): string | null {
  const brut = valeur?.trim();
  if (!brut) return null;
  try {
    return formatPhone(brut);
  } catch {
    const propre = textePropre(brut);
    return propre || null;
  }
}

function detailMois(etat: EtatListeCotisation): string | null {
  if (etat.retardMois > 0) return `retard ${etat.retardMois} mois`;
  if (etat.avanceMois > 0) return `avance ${etat.avanceMois} mois`;
  // Aucune mensualité échue : le montant dû est l'inscription de l'année.
  if (etat.montantDu > 0) return "à jour des mois";
  return null;
}

function situation(etat: EtatListeCotisation): string {
  const principal =
    etat.montantDu > 0 ? `doit ${formatMontant(etat.montantDu)}` : "à jour";
  const mois = detailMois(etat);
  return mois ? `${principal} · ${mois}` : principal;
}

function ligneMembre(index: number, etat: EtatListeCotisation, annee: number): string {
  const nom = textePropre(nomAffiche(etat.nom, etat.prenom));
  const inscription = etat.inscriptionAnneePayee ? "✅" : "❌";
  return `${index}. ${PASTILLES[etat.pastille].emoji} ${nom} — ${situation(etat)} · Inscr. ${annee} ${inscription}`;
}

export function texteListeCotisations(
  etats: readonly EtatListeCotisation[],
  reglages: ReglagesListe,
  tarifs: TarifLedger[],
  dateRef: Date,
): string {
  const annee = anneeDe(dateRef);
  const inscription = tarifEnVigueur(tarifs, "INSCRIPTION", janvier(annee));
  const mensualite = tarifEnVigueur(tarifs, "MENSUALITE", dateRef);
  const actifs = etats.filter((etat) => etat.statut === "ACTIF").sort(comparerNoms);

  const compte = { A_JOUR: 0, ALERTE: 0, RETARD: 0 };
  for (const etat of actifs) compte[etat.pastille] += 1;

  const telephone = telephoneDe(reglages.telephoneTresorier);
  const payer = telephone
    ? `_Pour payer : trésorier au ${telephone}_`
    : "_Pour payer : contactez le trésorier_";
  const membres = actifs.map((etat, index) => ligneMembre(index + 1, etat, annee));

  return [
    `*${associationDe(reglages.nomAssociation)} — État des cotisations*`,
    `_Au ${formatDate(dateRef)} · Inscription ${annee} : ${formatMontant(inscription.montant)} · Mensualité : ${formatFCFA(mensualite.montant)}_`,
    "",
    `✅ ${compte.A_JOUR} à jour · ⚠️ ${compte.ALERTE} · ❌ ${compte.RETARD}`,
    ...(membres.length > 0 ? ["", ...membres] : []),
    "",
    payer,
    `_Votre situation : ${adresseDe(reglages.adresseSite)}_`,
  ].join("\n");
}

function auPlusTard(date: Date, dateRef: Date): boolean {
  return toIsoDate(date) <= toIsoDate(dateRef);
}

function sommesParMembre(
  versements: readonly VersementListe[],
  dateRef: Date,
): Map<string, number> {
  const sommes = new Map<string, number>();
  for (const versement of versements) {
    if (versement.annule || versement.montant <= 0) continue;
    if (!auPlusTard(versement.date, dateRef)) continue;
    sommes.set(
      versement.membreId,
      (sommes.get(versement.membreId) ?? 0) + versement.montant,
    );
  }
  return sommes;
}

function ligneCollecte(collecte: number, attendu: number | null): string {
  const pourcent = pourcentCollecte(collecte, attendu);
  if (pourcent === null || attendu === null) {
    return `_Collecté : ${formatFCFA(collecte)}_`;
  }
  return `_Collecté : ${formatMontant(collecte)} / ${formatFCFA(attendu)} (${pourcent} %)_`;
}

function ligneFixe(
  index: number,
  participant: ParticipantListe,
  verse: number,
  montant: number,
): string {
  const nom = textePropre(nomAffiche(participant.nom, participant.prenom));
  if (verse <= 0) {
    return `${index}. ❌ ${nom} — ${formatMontant(0)} / ${formatMontant(montant)}`;
  }
  if (verse >= montant) {
    return `${index}. ✅ ${nom} — payé`;
  }
  return `${index}. 🟡 ${nom} — ${formatMontant(verse)} / ${formatMontant(montant)}`;
}

function ligneLibre(index: number, participant: ParticipantListe, verse: number): string {
  const nom = textePropre(nomAffiche(participant.nom, participant.prenom));
  return `${index}. ${nom} — ${formatFCFA(verse)}`;
}

export function texteListeExceptionnelle(
  cotisation: CotisationListe,
  participants: readonly ParticipantListe[],
  versements: readonly VersementListe[],
  dateRef: Date,
): string {
  const association = associationDe(cotisation.nomAssociation);
  const titre = textePropre(cotisation.titre) || "Cotisation";
  const actifs = participants
    .filter((participant) => participant.statut === "ACTIF")
    .sort(comparerNoms);
  const sommes = sommesParMembre(versements, dateRef);
  const verseDe = (id: string) => sommes.get(id) ?? 0;

  const entete = [`*${association} — ${titre}*`];
  const montant = cotisation.montant;
  const fixe = cotisation.type !== "LIBRE" && montant !== null && montant > 0;

  if (fixe && montant !== null) {
    const morceaux = [formatFCFA(montant)];
    if (cotisation.dateLimite) {
      morceaux.push(`Date limite : ${formatDate(cotisation.dateLimite)}`);
    }
    entete.push(`_${morceaux.join(" · ")}_`);
    const collecte = actifs.reduce((somme, participant) => somme + verseDe(participant.id), 0);
    entete.push(ligneCollecte(collecte, montant * actifs.length));
    const lignes = actifs.map((participant, index) =>
      ligneFixe(index + 1, participant, verseDe(participant.id), montant),
    );
    return lignes.length > 0 ? `${entete.join("\n")}\n\n${lignes.join("\n")}` : entete.join("\n");
  }

  if (cotisation.dateLimite) {
    entete.push(`_Date limite : ${formatDate(cotisation.dateLimite)}_`);
  }
  const contributeurs = actifs.filter((participant) => verseDe(participant.id) > 0);
  const total = contributeurs.reduce(
    (somme, participant) => somme + verseDe(participant.id),
    0,
  );
  const objectif =
    cotisation.objectif !== null && cotisation.objectif > 0 ? cotisation.objectif : null;
  entete.push(ligneCollecte(total, objectif));
  const lignes = contributeurs.map((participant, index) =>
    ligneLibre(index + 1, participant, verseDe(participant.id)),
  );
  const blocs = [entete.join("\n")];
  if (lignes.length > 0) blocs.push(lignes.join("\n"));
  blocs.push(`_Total : ${formatFCFA(total)}_`);
  return blocs.join("\n\n");
}

/**
 * Découpe sur les sauts de ligne. Le préfixe `_(1/3)_` est réservé d'avance
 * pour que le message final, numérotation comprise, reste sous la limite.
 * Une ligne plus longue que la limite reste entière.
 */
export function decouperMessages(texte: string, limite = LIMITE_MESSAGE): string[] {
  if (texte.length <= limite) return [texte];

  const lignes = texte.split("\n");
  const budget = limite - RESERVE_PREFIXE;
  if (budget < 1) {
    const total = lignes.length;
    return lignes.map((ligne, index) => `_(${index + 1}/${total})_\n${ligne}`);
  }

  const paquets: string[][] = [];
  let courant: string[] = [];
  let taille = 0;

  for (const ligne of lignes) {
    const separateur = courant.length === 0 ? 0 : 1;
    if (courant.length > 0 && taille + separateur + ligne.length > budget) {
      paquets.push(courant);
      courant = [];
      taille = 0;
    }
    if (courant.length > 0) taille += 1;
    courant.push(ligne);
    taille += ligne.length;
  }
  if (courant.length > 0) paquets.push(courant);
  if (paquets.length <= 1) return [texte];

  const total = paquets.length;
  return paquets.map((paquet, index) => {
    return `_(${index + 1}/${total})_\n${paquet.join("\n")}`;
  });
}

export function libelleCaracteres(nombre: number): string {
  const texte = formatMontant(nombre);
  return nombre === 1 ? `${texte} caractère` : `${texte} caractères`;
}

export { lienGroupeWhatsApp } from "@/lib/whatsapp/lien";
