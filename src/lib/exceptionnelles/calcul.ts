import { formatFCFA, formatMontant } from "@/lib/money";

export const TYPES_EXCEPTIONNELLE = ["FIXE_TOUS", "FIXE_CHOISIS", "LIBRE"] as const;

export type TypeExceptionnelle = (typeof TYPES_EXCEPTIONNELLE)[number];

export const LIBELLES_TYPE: Record<TypeExceptionnelle, string> = {
  FIXE_TOUS: "Fixe pour tous",
  FIXE_CHOISIS: "Fixe pour certains",
  LIBRE: "Libre",
};

export type StatutParticipant = "paye" | "partiel" | "rien";

export const LIBELLES_STATUT: Record<StatutParticipant, string> = {
  paye: "Payé",
  partiel: "Partiel",
  rien: "Rien",
};

export type CibleOuverte = {
  id: string;
  titre: string;
  montant: number | null;
  membreIds: string[];
  verses: { membreId: string; montant: number }[];
};

export const MESSAGE_INTROUVABLE = "Cette cotisation est introuvable.";
export const MESSAGE_CLOTUREE = "Cette cotisation est clôturée.";
export const MESSAGE_HORS_PARTICIPATION =
  "Ce membre ne participe pas à cette cotisation.";
export const MESSAGE_DEJA_PAYE = "Ce membre a déjà payé.";
export const MESSAGE_DEJA_VERSE = "Ce participant a déjà versé.";
export const MESSAGE_SANS_MONTANT = "Cette cotisation n'a pas de montant.";

export function montantFixe(
  type: TypeExceptionnelle,
  montant: number | null,
): number | null {
  if (type === "LIBRE") return null;
  return montant;
}

export function montantAttendu(params: {
  type: TypeExceptionnelle;
  montant: number | null;
  objectif: number | null;
  nombreParticipants: number;
}): number | null {
  if (params.type === "LIBRE") return params.objectif;
  if (params.montant === null) return null;
  return params.montant * params.nombreParticipants;
}

export function pourcentCollecte(
  collecte: number,
  attendu: number | null,
): number | null {
  if (attendu === null || attendu <= 0) return null;
  return Math.round((collecte * 100) / attendu);
}

export function largeurBarre(pourcent: number): number {
  return Math.min(100, Math.max(0, pourcent));
}

export function libelleCollecte(collecte: number, attendu: number | null): string {
  if (attendu === null) return formatFCFA(collecte);
  return `${formatMontant(collecte)} / ${formatFCFA(attendu)}`;
}

export function libelleVerse(verse: number, montantDu: number | null): string {
  if (montantDu === null) return formatFCFA(verse);
  return `${formatMontant(verse)} / ${formatFCFA(montantDu)}`;
}

export function statutParticipant(
  verse: number,
  montantDu: number | null,
): StatutParticipant {
  if (verse <= 0) return "rien";
  if (montantDu === null || verse >= montantDu) return "paye";
  return "partiel";
}

export function resteDu(montantDu: number | null, verse: number): number | null {
  if (montantDu === null) return null;
  return Math.max(0, montantDu - Math.max(0, verse));
}

export function depasseReste(
  montantDu: number | null,
  verse: number,
  nouveau: number,
): boolean {
  const reste = resteDu(montantDu, verse);
  if (reste === null) return false;
  return nouveau > reste;
}

export function messageDepassement(reste: number): string {
  if (reste <= 0) return MESSAGE_DEJA_PAYE;
  return `Ce versement dépasse le reste dû (${formatFCFA(reste)}).`;
}

export function evaluerVersement(params: {
  cloturee: boolean;
  participant: boolean;
  type: TypeExceptionnelle;
  montant: number | null;
  dejaVerse: number;
  nouveau: number;
}):
  | { ok: true; verse: number; montantFixe: number | null }
  | { ok: false; message: string } {
  if (params.cloturee) return { ok: false, message: MESSAGE_CLOTUREE };
  if (!params.participant) {
    return { ok: false, message: MESSAGE_HORS_PARTICIPATION };
  }
  if (!Number.isInteger(params.nouveau) || params.nouveau <= 0) {
    return { ok: false, message: "Indiquez un montant." };
  }

  const fixe = montantFixe(params.type, params.montant);
  if (params.type !== "LIBRE" && (fixe === null || fixe <= 0)) {
    return { ok: false, message: MESSAGE_SANS_MONTANT };
  }

  const deja = Math.max(0, params.dejaVerse);
  if (depasseReste(fixe, deja, params.nouveau)) {
    return { ok: false, message: messageDepassement(resteDu(fixe, deja) ?? 0) };
  }

  return { ok: true, verse: deja + params.nouveau, montantFixe: fixe };
}
