import { Prisma, StatutMembre, VersementType } from "@prisma/client";

import { formatDate } from "@/lib/dates";
import { prisma } from "@/lib/db";
import {
  LIBELLES_STATUT,
  LIBELLES_TYPE,
  MESSAGE_CLOTUREE,
  MESSAGE_DEJA_VERSE,
  MESSAGE_INTROUVABLE,
  libelleVerse,
  montantAttendu,
  montantFixe,
  pourcentCollecte,
  statutParticipant,
  type CibleOuverte,
  type StatutParticipant,
  type TypeExceptionnelle,
} from "@/lib/exceptionnelles/calcul";
import { comparerNoms, nomAffiche } from "@/lib/membres/liste";
import { formatPhone } from "@/lib/phone";

const FILTRE_ACTIF = {
  statut: StatutMembre.ACTIF,
  cotisant: true,
} as const;

export type MembreChoix = {
  id: string;
  nom: string;
  prenom: string;
  telephone: string;
  nomAffiche: string;
  telephoneAffiche: string;
};

export type LigneCotisation = {
  id: string;
  titre: string;
  libelleType: string;
  cloturee: boolean;
  dateLimite: string | null;
  collecte: number;
  attendu: number | null;
  pourcent: number | null;
};

export type ParticipantDetail = {
  id: string;
  nomAffiche: string;
  statut: StatutParticipant;
  libelleStatut: string;
  libelleMontant: string;
  verse: number;
  reste: number | null;
  peutRetirer: boolean;
};

export type DetailCotisation = {
  id: string;
  titre: string;
  libelleType: string;
  cloturee: boolean;
  dateLimite: string | null;
  collecte: number;
  attendu: number | null;
  pourcent: number | null;
  montantFixe: number | null;
  participants: ParticipantDetail[];
  candidats: MembreChoix[];
};

export type CotisationVerrouillee = {
  id: string;
  titre: string;
  type: TypeExceptionnelle;
  montant: number | null;
  cloturee: boolean;
};

class ExceptionnelleRefuse extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExceptionnelleRefuse";
  }
}

function estType(valeur: string): valeur is TypeExceptionnelle {
  return valeur === "FIXE_TOUS" || valeur === "FIXE_CHOISIS" || valeur === "LIBRE";
}

function telephoneAffiche(valeur: string): string {
  try {
    return formatPhone(valeur);
  } catch {
    return valeur;
  }
}

function presenterMembre(membre: {
  id: string;
  nom: string;
  prenom: string;
  telephone: string;
}): MembreChoix {
  return {
    id: membre.id,
    nom: membre.nom,
    prenom: membre.prenom,
    telephone: membre.telephone,
    nomAffiche: nomAffiche(membre.nom, membre.prenom),
    telephoneAffiche: telephoneAffiche(membre.telephone),
  };
}

function commeEntier(valeur: unknown): number | null {
  if (valeur === null || valeur === undefined) return null;
  const nombre = typeof valeur === "bigint" ? Number(valeur) : Number(valeur);
  if (!Number.isInteger(nombre)) return null;
  return nombre;
}

export async function verrouillerCotisation(
  tx: Prisma.TransactionClient,
  id: string,
): Promise<CotisationVerrouillee | null> {
  const lignes = await tx.$queryRaw<
    Array<{
      id: string;
      titre: string;
      type: string;
      montant: number | null;
      cloturee: boolean;
    }>
  >`
    SELECT id, titre, type::text AS type, montant, cloturee
    FROM "CotisationExceptionnelle"
    WHERE id = ${id}
    FOR UPDATE
  `;
  const ligne = lignes[0];
  if (!ligne || !estType(ligne.type)) return null;
  return {
    id: ligne.id,
    titre: ligne.titre,
    type: ligne.type,
    montant: commeEntier(ligne.montant),
    cloturee: ligne.cloturee === true,
  };
}

async function lireActifs(
  client: Prisma.TransactionClient | typeof prisma,
): Promise<MembreChoix[]> {
  const lignes = await client.membre.findMany({
    where: FILTRE_ACTIF,
    select: { id: true, nom: true, prenom: true, telephone: true },
  });
  return lignes.sort(comparerNoms).map(presenterMembre);
}

export async function membresActifs(): Promise<MembreChoix[]> {
  return lireActifs(prisma);
}

export async function listerCotisations(): Promise<LigneCotisation[]> {
  const cotisations = await prisma.cotisationExceptionnelle.findMany({
    orderBy: [{ cloturee: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      titre: true,
      type: true,
      montant: true,
      objectif: true,
      dateLimite: true,
      cloturee: true,
      _count: { select: { participants: true } },
    },
  });
  if (cotisations.length === 0) return [];

  const sommes = await prisma.versement.groupBy({
    by: ["exceptionnelleId"],
    where: {
      annule: false,
      type: VersementType.EXCEPTIONNELLE,
      exceptionnelleId: { in: cotisations.map((cotisation) => cotisation.id) },
    },
    _sum: { montant: true },
  });
  const collectes = new Map<string, number>();
  for (const ligne of sommes) {
    if (!ligne.exceptionnelleId) continue;
    collectes.set(ligne.exceptionnelleId, ligne._sum.montant ?? 0);
  }

  return cotisations.map((cotisation) => {
    const collecte = collectes.get(cotisation.id) ?? 0;
    const attendu = montantAttendu({
      type: cotisation.type,
      montant: cotisation.montant,
      objectif: cotisation.objectif,
      nombreParticipants: cotisation._count.participants,
    });
    return {
      id: cotisation.id,
      titre: cotisation.titre,
      libelleType: LIBELLES_TYPE[cotisation.type],
      cloturee: cotisation.cloturee,
      dateLimite: cotisation.dateLimite ? formatDate(cotisation.dateLimite) : null,
      collecte,
      attendu,
      pourcent: pourcentCollecte(collecte, attendu),
    };
  });
}

export async function chargerDetail(id: string): Promise<DetailCotisation | null> {
  const cotisation = await prisma.cotisationExceptionnelle.findUnique({
    where: { id },
    select: {
      id: true,
      titre: true,
      type: true,
      montant: true,
      objectif: true,
      dateLimite: true,
      cloturee: true,
      participants: {
        select: {
          membre: {
            select: { id: true, nom: true, prenom: true },
          },
        },
      },
    },
  });
  if (!cotisation) return null;

  const sommes = await prisma.versement.groupBy({
    by: ["membreId"],
    where: { exceptionnelleId: id, annule: false },
    _sum: { montant: true },
  });
  const verses = new Map<string, number>();
  for (const ligne of sommes) {
    verses.set(ligne.membreId, ligne._sum.montant ?? 0);
  }

  const fixe = montantFixe(cotisation.type, cotisation.montant);
  const participants = cotisation.participants
    .map((participation) => {
      const verse = verses.get(participation.membre.id) ?? 0;
      const statut = statutParticipant(verse, fixe);
      return {
        id: participation.membre.id,
        nom: participation.membre.nom,
        prenom: participation.membre.prenom,
        nomAffiche: nomAffiche(participation.membre.nom, participation.membre.prenom),
        statut,
        libelleStatut: LIBELLES_STATUT[statut],
        libelleMontant: libelleVerse(verse, fixe),
        verse,
        reste: fixe === null ? null : Math.max(0, fixe - verse),
        peutRetirer: !cotisation.cloturee && verse <= 0,
      };
    })
    .sort(comparerNoms);

  const inscrits = new Set(participants.map((participant) => participant.id));
  const candidats = cotisation.cloturee
    ? []
    : (await lireActifs(prisma)).filter((membre) => !inscrits.has(membre.id));
  const collecte = [...verses.values()].reduce((somme, montant) => somme + montant, 0);
  const attendu = montantAttendu({
    type: cotisation.type,
    montant: cotisation.montant,
    objectif: cotisation.objectif,
    nombreParticipants: participants.length,
  });

  return {
    id: cotisation.id,
    titre: cotisation.titre,
    libelleType: LIBELLES_TYPE[cotisation.type],
    cloturee: cotisation.cloturee,
    dateLimite: cotisation.dateLimite ? formatDate(cotisation.dateLimite) : null,
    collecte,
    attendu,
    pourcent: pourcentCollecte(collecte, attendu),
    montantFixe: fixe,
    participants,
    candidats,
  };
}

export async function ciblesOuvertes(): Promise<CibleOuverte[]> {
  const cotisations = await prisma.cotisationExceptionnelle.findMany({
    where: { cloturee: false },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      titre: true,
      type: true,
      montant: true,
      participants: { select: { membreId: true } },
    },
  });
  if (cotisations.length === 0) return [];

  const sommes = await prisma.versement.groupBy({
    by: ["exceptionnelleId", "membreId"],
    where: {
      annule: false,
      type: VersementType.EXCEPTIONNELLE,
      exceptionnelleId: { in: cotisations.map((cotisation) => cotisation.id) },
    },
    _sum: { montant: true },
  });
  const verses = new Map<string, { membreId: string; montant: number }[]>();
  for (const ligne of sommes) {
    if (!ligne.exceptionnelleId) continue;
    const liste = verses.get(ligne.exceptionnelleId) ?? [];
    liste.push({
      membreId: ligne.membreId,
      montant: ligne._sum.montant ?? 0,
    });
    verses.set(ligne.exceptionnelleId, liste);
  }

  return cotisations.map((cotisation) => ({
    id: cotisation.id,
    titre: cotisation.titre,
    montant: montantFixe(cotisation.type, cotisation.montant),
    membreIds: cotisation.participants.map((participant) => participant.membreId),
    verses: verses.get(cotisation.id) ?? [],
  }));
}

export async function creerCotisation(
  acteurId: string,
  saisie: {
    titre: string;
    type: TypeExceptionnelle;
    montant: number | null;
    objectif: number | null;
    dateLimite: Date | null;
    membreIds: string[];
  },
): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  try {
    return await prisma.$transaction(async (tx) => {
      const titre = saisie.titre.trim();
      if (titre.length === 0 || titre.length > 120) {
        throw new ExceptionnelleRefuse("Indiquez un titre.");
      }
      if (saisie.type !== "LIBRE" && (saisie.montant === null || saisie.montant <= 0)) {
        throw new ExceptionnelleRefuse("Indiquez le montant.");
      }

      let ids: string[];
      if (saisie.type === "FIXE_TOUS") {
        const actifs = await tx.membre.findMany({
          where: FILTRE_ACTIF,
          select: { id: true },
        });
        if (actifs.length === 0) {
          throw new ExceptionnelleRefuse("Aucun membre actif à inscrire.");
        }
        ids = actifs.map((membre) => membre.id);
      } else if (saisie.type === "FIXE_CHOISIS") {
        const uniques = [...new Set(saisie.membreIds)];
        if (uniques.length === 0) {
          throw new ExceptionnelleRefuse("Cochez au moins un membre.");
        }
        const trouves = await tx.membre.findMany({
          where: { id: { in: uniques }, ...FILTRE_ACTIF },
          select: { id: true },
        });
        if (trouves.length !== uniques.length) {
          throw new ExceptionnelleRefuse("Un membre choisi n'est plus actif.");
        }
        ids = uniques;
      } else {
        ids = [];
      }

      const cree = await tx.cotisationExceptionnelle.create({
        data: {
          titre,
          type: saisie.type,
          montant: saisie.type === "LIBRE" ? null : saisie.montant,
          objectif: saisie.type === "LIBRE" ? saisie.objectif : null,
          dateLimite: saisie.dateLimite,
          createdById: acteurId,
          participants:
            ids.length > 0
              ? { create: ids.map((membreId) => ({ membreId })) }
              : undefined,
        },
        select: { id: true },
      });
      return { ok: true as const, id: cree.id };
    });
  } catch (error) {
    if (error instanceof ExceptionnelleRefuse) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function ajouterParticipant(
  cotisationId: string,
  membreId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await prisma.$transaction(async (tx) => {
      const cotisation = await verrouillerCotisation(tx, cotisationId);
      if (!cotisation) throw new ExceptionnelleRefuse(MESSAGE_INTROUVABLE);
      if (cotisation.cloturee) throw new ExceptionnelleRefuse(MESSAGE_CLOTUREE);

      const membre = await tx.membre.findFirst({
        where: { id: membreId, ...FILTRE_ACTIF },
        select: { id: true },
      });
      if (!membre) {
        throw new ExceptionnelleRefuse("Seuls les membres actifs peuvent être ajoutés.");
      }

      await tx.participationExceptionnelle.createMany({
        data: [{ cotisationId, membreId }],
        skipDuplicates: true,
      });
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof ExceptionnelleRefuse) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function retirerParticipant(
  cotisationId: string,
  membreId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await prisma.$transaction(async (tx) => {
      const cotisation = await verrouillerCotisation(tx, cotisationId);
      if (!cotisation) throw new ExceptionnelleRefuse(MESSAGE_INTROUVABLE);
      if (cotisation.cloturee) throw new ExceptionnelleRefuse(MESSAGE_CLOTUREE);

      const somme = await tx.versement.aggregate({
        where: { exceptionnelleId: cotisationId, membreId, annule: false },
        _sum: { montant: true },
      });
      if ((somme._sum.montant ?? 0) > 0) {
        throw new ExceptionnelleRefuse(MESSAGE_DEJA_VERSE);
      }

      const supprime = await tx.participationExceptionnelle.deleteMany({
        where: { cotisationId, membreId },
      });
      if (supprime.count === 0) {
        throw new ExceptionnelleRefuse("Ce membre n'est pas participant.");
      }
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof ExceptionnelleRefuse) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function cloturerCotisation(
  cotisationId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await prisma.$transaction(async (tx) => {
      const cotisation = await verrouillerCotisation(tx, cotisationId);
      if (!cotisation) throw new ExceptionnelleRefuse(MESSAGE_INTROUVABLE);
      if (cotisation.cloturee) return;
      await tx.cotisationExceptionnelle.update({
        where: { id: cotisationId },
        data: { cloturee: true },
      });
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof ExceptionnelleRefuse) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}
