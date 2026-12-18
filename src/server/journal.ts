import type { Prisma } from "@prisma/client";

import { formatDateHeure } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { correspondRecherche, nomAffiche } from "@/lib/membres/liste";
import {
  TAILLE_PAGE_JOURNAL,
  actionJournalDemandee,
  libelleAction,
  libelleCompteJournal,
  lirePageJournal,
  resumeJournal,
} from "@/lib/reglages/journal";

export type LigneJournal = {
  id: string;
  quand: string;
  action: string;
  acteur: string;
  resume: string;
  concerne: string | null;
};

export type VueJournal = {
  lignes: LigneJournal[];
  total: number;
  compte: string;
  page: number;
  pages: number;
  action: string;
  q: string;
  filtreSansMembre: boolean;
};

function lireObjet(details: unknown): Record<string, unknown> {
  if (details && typeof details === "object" && !Array.isArray(details)) {
    return details as Record<string, unknown>;
  }
  return {};
}

export async function chargerJournal(params: {
  action: string;
  q: string;
  page: string;
}): Promise<VueJournal> {
  const action = actionJournalDemandee(params.action) ?? "";
  const q = params.q.trim();
  const pageDemandee = lirePageJournal(params.page);
  const filtreMembre = q.length >= 2;

  const membres = await prisma.membre.findMany({
    select: { id: true, nom: true, prenom: true, telephone: true },
  });
  const parId = new Map(
    membres.map((membre) => [membre.id, nomAffiche(membre.nom, membre.prenom)]),
  );
  const idsMembres = filtreMembre
    ? membres.filter((membre) => correspondRecherche(membre, q)).map((membre) => membre.id)
    : null;

  if (idsMembres && idsMembres.length === 0) {
    return {
      lignes: [],
      total: 0,
      compte: libelleCompteJournal(0),
      page: 1,
      pages: 1,
      action,
      q,
      filtreSansMembre: true,
    };
  }

  const where: Prisma.JournalAuditWhereInput = {};
  if (action) where.action = action;
  if (idsMembres) {
    where.OR = [
      { acteurId: { in: idsMembres } },
      { entite: "Membre", entiteId: { in: idsMembres } },
      ...idsMembres.map((id) => ({
        details: { path: ["membreId"], equals: id },
      })),
    ];
  }

  const total = await prisma.journalAudit.count({ where });
  const pages = Math.max(1, Math.ceil(total / TAILLE_PAGE_JOURNAL));
  const page = Math.min(pageDemandee, pages);
  const lignes = await prisma.journalAudit.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * TAILLE_PAGE_JOURNAL,
    take: TAILLE_PAGE_JOURNAL,
  });

  return {
    lignes: lignes.map((ligne) => {
      const details = lireObjet(ligne.details);
      const membreId =
        typeof details.membreId === "string"
          ? details.membreId
          : ligne.entite === "Membre"
            ? ligne.entiteId
            : null;
      const concerne =
        membreId && membreId !== ligne.acteurId
          ? (parId.get(membreId) ?? null)
          : null;
      return {
        id: ligne.id,
        quand: formatDateHeure(ligne.createdAt),
        action: libelleAction(ligne.action),
        acteur: parId.get(ligne.acteurId) ?? "Compte inconnu",
        resume: resumeJournal(ligne.action, ligne.details),
        concerne,
      };
    }),
    total,
    compte: libelleCompteJournal(total),
    page,
    pages,
    action,
    q,
    filtreSansMembre: false,
  };
}
