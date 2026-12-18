import {
  Prisma,
  StatutMembre,
  VersementType,
  type PrismaClient,
} from "@prisma/client";

import { prisma } from "@/lib/db";
import { imputer, type EntreeLedger } from "@/lib/ledger";
import {
  calculerEtats,
  entreeLedger,
  imputationsPersistantes,
  lireContexte,
  type LigneContexte,
  type MembreAvecEtat,
  type MembreLigne,
  type StatutRoster,
} from "@/server/vers-ledger";

const STATUTS_ROSTER: StatutMembre[] = [
  StatutMembre.ACTIF,
  StatutMembre.SUSPENDU,
  StatutMembre.DEMISSIONNAIRE,
];

type ClientLecture = PrismaClient | Prisma.TransactionClient;

type LigneMembreSql = {
  id: string;
  nom: string;
  prenom: string;
  telephone: string;
  statut: StatutMembre;
  dateDemande: Date;
  moisAdhesion: Date | null;
  moisDemission: Date | null;
  soldeOuverture: number;
};

type LigneSql = {
  origine: string;
  type: string | null;
  montant: number | null;
  date_effet: string | null;
  jour_limite: number | null;
  seuil_retard: number | null;
};

function estRoster(statut: StatutMembre): statut is StatutRoster {
  return (
    statut === StatutMembre.ACTIF ||
    statut === StatutMembre.SUSPENDU ||
    statut === StatutMembre.DEMISSIONNAIRE
  );
}

function membreLigne(ligne: LigneMembreSql): MembreLigne | null {
  if (!ligne.moisAdhesion || !estRoster(ligne.statut)) return null;
  return {
    id: ligne.id,
    nom: ligne.nom,
    prenom: ligne.prenom,
    telephone: ligne.telephone,
    statut: ligne.statut,
    dateDemande: ligne.dateDemande,
    moisAdhesion: ligne.moisAdhesion,
    moisDemission: ligne.moisDemission,
    soldeOuverture: ligne.soldeOuverture,
  };
}

function commeNombre(valeur: number | null): number | null {
  if (valeur === null) return null;
  return Number(valeur);
}

function commeDateTexte(valeur: unknown): string | null {
  if (valeur === null || valeur === undefined) return null;
  if (typeof valeur === "string") return valeur;
  if (valeur instanceof Date) {
    const mois = String(valeur.getUTCMonth() + 1).padStart(2, "0");
    const jour = String(valeur.getUTCDate()).padStart(2, "0");
    return `${valeur.getUTCFullYear()}-${mois}-${jour}`;
  }
  return String(valeur);
}

async function chargerContexte(client: ClientLecture) {
  const lignes = await client.$queryRaw<LigneSql[]>`
    SELECT
      'tarif'::text AS origine,
      "type"::text AS type,
      montant,
      to_char("dateEffet", 'YYYY-MM-DD') AS date_effet,
      NULL::int AS jour_limite,
      NULL::int AS seuil_retard
    FROM "Tarif"
    UNION ALL
    SELECT
      'reglages'::text,
      NULL::text,
      NULL::int,
      NULL::text,
      "jourLimite",
      "seuilRetardMois"
    FROM "Reglages"
    WHERE id = 1
  `;

  const normalisees: LigneContexte[] = lignes.map((ligne) => ({
    origine: ligne.origine,
    type: ligne.type,
    montant: commeNombre(ligne.montant),
    dateEffet: commeDateTexte(ligne.date_effet),
    jourLimite: commeNombre(ligne.jour_limite),
    seuilRetardMois: commeNombre(ligne.seuil_retard),
  }));

  return lireContexte(normalisees);
}

const selectionMembre = {
  id: true,
  nom: true,
  prenom: true,
  telephone: true,
  statut: true,
  dateDemande: true,
  moisAdhesion: true,
  moisDemission: true,
  soldeOuverture: true,
} as const;

async function chargerEntree(
  client: ClientLecture,
  membreId: string,
): Promise<EntreeLedger> {
  const membre = await client.membre.findUnique({
    where: { id: membreId },
    select: selectionMembre,
  });
  const ligne = membre ? membreLigne(membre) : null;
  if (!ligne) {
    throw new Error("Membre introuvable ou sans mois d'adhésion.");
  }

  const [suspensions, versements, contexte] = await Promise.all([
    client.suspension.findMany({
      where: { membreId },
      select: { membreId: true, moisDebut: true, moisFin: true },
    }),
    client.versement.findMany({
      where: {
        membreId,
        type: VersementType.COTISATION,
        annule: false,
      },
      select: {
        id: true,
        membreId: true,
        date: true,
        createdAt: true,
        montant: true,
      },
    }),
    chargerContexte(client),
  ]);

  return entreeLedger({
    membre: ligne,
    suspensions,
    versements,
    tarifs: contexte.tarifs,
    reglages: contexte.reglages,
  });
}

export async function chargerEntreeLedger(
  membreId: string,
  client: ClientLecture = prisma,
): Promise<EntreeLedger> {
  return chargerEntree(client, membreId);
}

/**
 * Quatre lectures en parallèle : le roster (actifs, suspendus et
 * démissionnaires, pour le filtre de la liste), les suspensions, les
 * versements de cotisation non annulés, puis tarifs et réglages dans la
 * même requête. Le calcul se fait ensuite en mémoire.
 */
export async function chargerTousLesEtats(
  dateRef: Date,
  client: ClientLecture = prisma,
): Promise<MembreAvecEtat[]> {
  const [membres, suspensions, versements, contexte] = await Promise.all([
    client.membre.findMany({
      where: {
        cotisant: true,
        statut: { in: STATUTS_ROSTER },
      },
      select: selectionMembre,
    }),
    client.suspension.findMany({
      select: { membreId: true, moisDebut: true, moisFin: true },
    }),
    client.versement.findMany({
      where: { type: VersementType.COTISATION, annule: false },
      select: {
        id: true,
        membreId: true,
        date: true,
        createdAt: true,
        montant: true,
      },
    }),
    chargerContexte(client),
  ]);

  const roster = membres.flatMap((ligne) => {
    const membre = membreLigne(ligne);
    return membre ? [membre] : [];
  });
  const ids = new Set(roster.map((membre) => membre.id));

  return calculerEtats(
    roster,
    suspensions.filter((ligne) => ids.has(ligne.membreId)),
    versements.filter((ligne) => ids.has(ligne.membreId)),
    contexte.tarifs,
    contexte.reglages,
    dateRef,
  );
}

export async function recalculerMembre(
  membreId: string,
  tx: Prisma.TransactionClient,
): Promise<void> {
  const entree = await chargerEntree(tx, membreId);
  const resultat = imputer(entree);
  await tx.imputation.deleteMany({ where: { membreId } });
  const data = imputationsPersistantes(membreId, resultat.imputations);
  if (data.length > 0) {
    await tx.imputation.createMany({ data });
  }
}
