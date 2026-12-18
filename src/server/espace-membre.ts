import { VersementType } from "@prisma/client";

import {
  exigePinSix,
  hacherPin,
  pinEstValide,
  verifierPin,
} from "@/lib/auth/pin";
import { formatDate, monthKey } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { lienReglement } from "@/lib/espace/paiement";
import { messageNouveauPin } from "@/lib/espace/pin-schema";
import { etat, type CelluleGrille, type Pastille } from "@/lib/ledger";
import {
  LIBELLES_TYPE,
  montantFixe,
  resteDu,
  statutParticipant,
} from "@/lib/exceptionnelles/calcul";
import {
  inscriptionDue,
  libelleSituation,
  libelleVersement,
  valeurInscription,
} from "@/lib/membres/textes";
import { formatFCFA } from "@/lib/money";
import { chargerEntreeLedger } from "@/server/ledger-service";

export type VueSituation = {
  pastille: Pastille;
  montantDu: string;
  situation: string;
  annee: number;
  inscription: string;
  grille: CelluleGrille[];
};

export type EspaceSituation = {
  lienTresorier: string | null;
  situation: VueSituation | null;
};

export type LigneRecu = {
  id: string;
  ligne: string;
  annule: boolean;
  motif: string | null;
};

export type RecuMembre = {
  texte: string;
  annule: boolean;
  motif: string | null;
};

export type LigneParticipation = {
  id: string;
  titre: string;
  cloturee: boolean;
  detail: string;
  verse: string;
  reste: string;
  statut: string;
};

const LIBELLE_PARTICIPATION = {
  paye: "Payé",
  partiel: "Partiel",
  rien: "Pas encore versé",
} as const;

function pinRefuse(champs: Record<string, string>): {
  ok: false;
  champs: Record<string, string>;
} {
  return { ok: false, champs };
}

export async function chargerEspaceSituation(
  membreId: string,
  dateRef: Date,
): Promise<EspaceSituation | null> {
  const [membre, reglages] = await Promise.all([
    prisma.membre.findUnique({
      where: { id: membreId },
      select: { nom: true, prenom: true, moisAdhesion: true },
    }),
    prisma.reglages.findUnique({
      where: { id: 1 },
      select: { telephoneTresorier: true },
    }),
  ]);
  if (!membre) return null;

  const lienTresorier = lienReglement(
    reglages?.telephoneTresorier,
    membre.nom,
    membre.prenom,
  );
  if (!membre.moisAdhesion) {
    return { lienTresorier, situation: null };
  }

  const calcul = etat({
    ...(await chargerEntreeLedger(membreId)),
    dateRef,
  });
  const annee = Number(monthKey(dateRef).slice(0, 4));

  return {
    lienTresorier,
    situation: {
      pastille: calcul.pastille,
      montantDu: formatFCFA(calcul.montantDu),
      situation: libelleSituation(calcul),
      annee,
      inscription: valeurInscription(
        inscriptionDue(calcul.grille),
        calcul.inscriptionAnneePayee,
      ),
      grille: calcul.grille,
    },
  };
}

export async function listerRecus(membreId: string): Promise<LigneRecu[]> {
  const versements = await prisma.versement.findMany({
    where: { membreId },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      numeroRecu: true,
      montant: true,
      mode: true,
      reference: true,
      date: true,
      annule: true,
      motifAnnulation: true,
      exceptionnelle: { select: { titre: true } },
    },
  });

  return versements.map((versement) => {
    const base = `n° ${versement.numeroRecu} · ${libelleVersement(versement)}`;
    return {
      id: versement.id,
      ligne: versement.exceptionnelle
        ? `${base} · ${versement.exceptionnelle.titre}`
        : base,
      annule: versement.annule,
      motif: versement.motifAnnulation,
    };
  });
}

/** Le versement n'est renvoyé que s'il appartient à membreId. */
export async function lireRecu(
  membreId: string,
  versementId: string,
): Promise<RecuMembre | null> {
  if (versementId.trim() === "") return null;
  const versement = await prisma.versement.findFirst({
    where: { id: versementId, membreId },
    select: { texteRecu: true, annule: true, motifAnnulation: true },
  });
  if (!versement) return null;
  return {
    texte: versement.texteRecu,
    annule: versement.annule,
    motif: versement.motifAnnulation,
  };
}

export async function participationsDuMembre(
  membreId: string,
): Promise<LigneParticipation[]> {
  const participations = await prisma.participationExceptionnelle.findMany({
    where: { membreId },
    select: {
      cotisation: {
        select: {
          id: true,
          titre: true,
          type: true,
          montant: true,
          dateLimite: true,
          cloturee: true,
          createdAt: true,
        },
      },
    },
  });
  if (participations.length === 0) return [];

  const ids = participations.map((participation) => participation.cotisation.id);
  const sommes = await prisma.versement.groupBy({
    by: ["exceptionnelleId"],
    where: {
      membreId,
      annule: false,
      type: VersementType.EXCEPTIONNELLE,
      exceptionnelleId: { in: ids },
    },
    _sum: { montant: true },
  });
  const verses = new Map<string, number>();
  for (const ligne of sommes) {
    if (!ligne.exceptionnelleId) continue;
    verses.set(ligne.exceptionnelleId, ligne._sum.montant ?? 0);
  }

  const lignes = participations.map((participation) => {
    const cotisation = participation.cotisation;
    const verse = verses.get(cotisation.id) ?? 0;
    const fixe = montantFixe(cotisation.type, cotisation.montant);
    const reste = resteDu(fixe, verse);
    const statut = statutParticipant(verse, fixe);
    const limite = cotisation.dateLimite
      ? ` · Limite ${formatDate(cotisation.dateLimite)}`
      : "";
    return {
      id: cotisation.id,
      titre: cotisation.titre,
      cloturee: cotisation.cloturee,
      detail: `${LIBELLES_TYPE[cotisation.type]}${limite}`,
      verse: formatFCFA(verse),
      reste: reste === null ? "—" : formatFCFA(reste),
      statut: LIBELLE_PARTICIPATION[statut],
      createdAt: cotisation.createdAt,
    };
  });

  lignes.sort((a, b) => {
    if (a.cloturee !== b.cloturee) return a.cloturee ? 1 : -1;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  return lignes.map((ligne) => ({
    id: ligne.id,
    titre: ligne.titre,
    cloturee: ligne.cloturee,
    detail: ligne.detail,
    verse: ligne.verse,
    reste: ligne.reste,
    statut: ligne.statut,
  }));
}

export async function changerPinMembre(
  membreId: string,
  saisie: { ancien: string; nouveau: string },
): Promise<
  { ok: true } | { ok: false; message?: string; champs?: Record<string, string> }
> {
  return prisma.$transaction(
    async (tx) => {
      const membre = await tx.membre.findUnique({
        where: { id: membreId },
        select: { pinHash: true, roles: true },
      });
      if (!membre) {
        return { ok: false, message: "Compte introuvable." };
      }

      const correct = await verifierPin(membre.pinHash, saisie.ancien);
      if (!correct) {
        return pinRefuse({ ancien: "L'ancien code est incorrect." });
      }
      if (saisie.ancien === saisie.nouveau) {
        return pinRefuse({
          nouveau: "Choisissez un code différent de l'ancien.",
        });
      }
      if (!pinEstValide(saisie.nouveau, membre.roles)) {
        return pinRefuse({
          nouveau: messageNouveauPin(exigePinSix(membre.roles)),
        });
      }

      const pinHash = await hacherPin(saisie.nouveau);
      await tx.membre.update({
        where: { id: membreId },
        data: {
          pinHash,
          pinLongueur: saisie.nouveau.length,
          pinAChanger: false,
        },
      });
      return { ok: true };
    },
    { timeout: 15_000 },
  );
}
