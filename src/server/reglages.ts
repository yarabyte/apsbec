import {
  Prisma,
  Role,
  StatutMembre,
  TarifType,
  type PrismaClient,
} from "@prisma/client";

import { formatPhone, normalizePhone } from "@/lib/phone";
import { comparerNoms, nomAffiche } from "@/lib/membres/liste";
import { formatFCFA } from "@/lib/money";
import { moisLabel, toIsoDate } from "@/lib/dates";
import { prisma } from "@/lib/db";
import {
  lireUrlApplication,
  messageInvitation,
  urlInscription,
} from "@/lib/reglages/invitation";
import { texteDureeRecalcul } from "@/lib/reglages/recalcul";
import {
  estRoleGerable,
  pinAChangerApresAttribution,
  retraitDernierAdminInterdit,
  rolesApresAttribution,
  type RoleGerable,
} from "@/lib/reglages/roles";
import type { ResultatReglage, SaisieTarif } from "@/lib/reglages/schema";
import {
  dateEffetAutorisee,
  statutTarif,
} from "@/lib/reglages/tarifs";
import type { CandidatRole, CategorieVue, LigneTarifVue } from "@/lib/reglages/types";
import { recalculerMembre } from "@/server/ledger-service";
import { recalculerImputationsParLots } from "@/server/recalcul-lots";

export type { CandidatRole, CategorieVue, LigneTarifVue } from "@/lib/reglages/types";

const STATUTS_ATTRIBUTION: StatutMembre[] = [
  StatutMembre.ACTIF,
  StatutMembre.SUSPENDU,
];

export type VueReglages = {
  tarifs: LigneTarifVue[];
  paiement: {
    jourLimite: number;
    seuilRetardMois: number;
    telephone: string;
  };
  soldeInitial: string;
  inscription: { url: string; message: string };
  categories: CategorieVue[];
  candidats: CandidatRole[];
  nombreAdmins: number;
};

function afficherTelephone(valeur: string | null): string {
  if (!valeur) return "";
  try {
    return formatPhone(valeur);
  } catch {
    return valeur;
  }
}

function estDoublon(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
  );
}

function estIntrouvable(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025"
  );
}

async function auditer(
  tx: Prisma.TransactionClient,
  acteurId: string,
  action: string,
  entite: string,
  entiteId: string,
  details: Prisma.InputJsonObject,
) {
  await tx.journalAudit.create({
    data: { acteurId, action, entite, entiteId, details },
  });
}

async function avecRecalcul(
  messageSansRecalcul: string,
  recalculer: boolean,
  ids?: readonly string[],
): Promise<ResultatReglage> {
  if (!recalculer) return { ok: true, message: messageSansRecalcul };
  try {
    const bilan = await recalculerImputationsParLots(ids ? { ids } : undefined);
    return { ok: true, message: texteDureeRecalcul(bilan.membres, bilan.dureeMs) };
  } catch (error) {
    console.error(error);
    return {
      ok: true,
      message: `${messageSansRecalcul} Le recalcul des imputations n'a pas abouti.`,
    };
  }
}

export async function chargerReglages(
  aujourdhui: Date,
  client: PrismaClient = prisma,
): Promise<VueReglages> {
  const [reglages, tarifs, categories, membres] = await Promise.all([
    client.reglages.findUnique({ where: { id: 1 } }),
    client.tarif.findMany({ orderBy: [{ dateEffet: "desc" }, { type: "asc" }] }),
    client.categorieDepense.findMany({ orderBy: { nom: "asc" } }),
    client.membre.findMany({
      where: {
        OR: [
          { statut: { in: STATUTS_ATTRIBUTION } },
          {
            roles: {
              hasSome: [
                Role.ADMIN,
                Role.TRESORIER,
                Role.PRESIDENT,
                Role.BUREAU,
                Role.COACH,
              ],
            },
          },
        ],
      },
      select: {
        id: true,
        nom: true,
        prenom: true,
        telephone: true,
        roles: true,
      },
    }),
  ]);

  if (!reglages) {
    throw new Error("Les réglages sont introuvables.");
  }

  const references = tarifs.map((tarif) => ({
    type: tarif.type,
    dateEffet: tarif.dateEffet,
  }));

  const candidats = membres
    .map((membre) => ({
      id: membre.id,
      nom: membre.nom,
      prenom: membre.prenom,
      nomAffiche: nomAffiche(membre.nom, membre.prenom),
      telephone: membre.telephone,
      telephoneAffiche: afficherTelephone(membre.telephone),
      roles: membre.roles.filter(estRoleGerable),
    }))
    .sort(comparerNoms);

  const url = urlInscription(lireUrlApplication());

  return {
    tarifs: tarifs.map((tarif) => ({
      id: tarif.id,
      type: tarif.type,
      libelleType: tarif.type === TarifType.INSCRIPTION ? "Inscription" : "Mensualité",
      montant: formatFCFA(tarif.montant),
      mois: moisLabel(tarif.dateEffet),
      statut: statutTarif(tarif, references, aujourdhui),
    })),
    paiement: {
      jourLimite: reglages.jourLimite,
      seuilRetardMois: reglages.seuilRetardMois,
      telephone: afficherTelephone(reglages.telephoneTresorier),
    },
    soldeInitial: String(reglages.soldeInitialCaisse),
    inscription: {
      url,
      message: messageInvitation(reglages.nomAssociation, url),
    },
    categories: categories.map((categorie) => ({
      id: categorie.id,
      nom: categorie.nom,
      actif: categorie.actif,
    })),
    candidats,
    nombreAdmins: membres.filter((membre) => membre.roles.includes(Role.ADMIN)).length,
  };
}

export async function ajouterTarif(
  acteurId: string,
  saisie: SaisieTarif,
  aujourdhui: Date,
  options?: { ids?: readonly string[] },
): Promise<ResultatReglage> {
  if (!dateEffetAutorisee(saisie.dateEffet, aujourdhui)) {
    return {
      ok: false,
      champs: { mois: "La date d'effet doit être le 1er d'un mois à venir." },
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const tarif = await tx.tarif.create({
        data: {
          type: saisie.type,
          montant: saisie.montant,
          dateEffet: saisie.dateEffet,
          createdById: acteurId,
        },
      });
      await auditer(tx, acteurId, "TARIF_AJOUTE", "Tarif", tarif.id, {
        type: saisie.type,
        montant: saisie.montant,
        dateEffet: toIsoDate(saisie.dateEffet),
      });
    });
  } catch (error) {
    if (estDoublon(error)) {
      return {
        ok: false,
        message: "Un tarif de ce type existe déjà à cette date.",
      };
    }
    throw error;
  }

  return avecRecalcul("Le tarif est enregistré.", true, options?.ids);
}

export async function enregistrerPaiement(
  acteurId: string,
  saisie: { jourLimite: number; seuilRetardMois: number; telephone: string },
  options?: { ids?: readonly string[] },
): Promise<ResultatReglage> {
  const telephone = normalizePhone(saisie.telephone);
  const actuel = await prisma.reglages.findUnique({ where: { id: 1 } });
  if (!actuel) return { ok: false, message: "Les réglages sont introuvables." };

  const jourChange = actuel.jourLimite !== saisie.jourLimite;
  const seuilChange = actuel.seuilRetardMois !== saisie.seuilRetardMois;
  const telephoneChange = actuel.telephoneTresorier !== telephone;
  if (!jourChange && !seuilChange && !telephoneChange) {
    return { ok: true, message: "Aucun changement." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.reglages.update({
      where: { id: 1 },
      data: {
        jourLimite: saisie.jourLimite,
        seuilRetardMois: saisie.seuilRetardMois,
        telephoneTresorier: telephone,
      },
    });
    await auditer(tx, acteurId, "REGLAGE_PAIEMENT", "Reglages", "1", {
      avant: {
        jourLimite: actuel.jourLimite,
        seuilRetardMois: actuel.seuilRetardMois,
        telephoneTresorier: actuel.telephoneTresorier,
      },
      apres: {
        jourLimite: saisie.jourLimite,
        seuilRetardMois: saisie.seuilRetardMois,
        telephoneTresorier: telephone,
      },
    });
  });

  return avecRecalcul(
    "Paiement enregistré.",
    jourChange || seuilChange,
    options?.ids,
  );
}

export async function enregistrerSoldeInitial(
  acteurId: string,
  saisie: { soldeInitial: number; motif: string },
): Promise<ResultatReglage> {
  const actuel = await prisma.reglages.findUnique({ where: { id: 1 } });
  if (!actuel) return { ok: false, message: "Les réglages sont introuvables." };
  if (actuel.soldeInitialCaisse === saisie.soldeInitial) {
    return { ok: true, message: "Aucun changement." };
  }

  const motif = saisie.motif.trim();
  await prisma.$transaction(async (tx) => {
    await tx.reglages.update({
      where: { id: 1 },
      data: { soldeInitialCaisse: saisie.soldeInitial },
    });
    await auditer(tx, acteurId, "REGLAGE_CAISSE", "Reglages", "1", {
      avant: actuel.soldeInitialCaisse,
      apres: saisie.soldeInitial,
      motif,
    });
  });

  return { ok: true, message: "Solde initial enregistré." };
}

export async function ajouterCategorie(
  acteurId: string,
  nom: string,
): Promise<ResultatReglage> {
  const propre = nom.trim().replace(/\s+/g, " ");
  const existe = await prisma.categorieDepense.findFirst({
    where: { nom: { equals: propre, mode: "insensitive" } },
    select: { id: true },
  });
  if (existe) {
    return { ok: false, message: "Cette catégorie existe déjà." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const categorie = await tx.categorieDepense.create({
        data: { nom: propre },
      });
      await auditer(tx, acteurId, "CATEGORIE_AJOUTEE", "CategorieDepense", categorie.id, {
        nom: propre,
      });
    });
  } catch (error) {
    if (estDoublon(error)) {
      return { ok: false, message: "Cette catégorie existe déjà." };
    }
    throw error;
  }

  return { ok: true, message: "Catégorie ajoutée." };
}

export async function basculerCategorie(
  acteurId: string,
  id: string,
  actif: boolean,
): Promise<ResultatReglage> {
  try {
    await prisma.$transaction(async (tx) => {
      const categorie = await tx.categorieDepense.update({
        where: { id },
        data: { actif },
      });
      await auditer(tx, acteurId, "CATEGORIE_MODIFIEE", "CategorieDepense", categorie.id, {
        nom: categorie.nom,
        actif,
      });
    });
  } catch (error) {
    if (estIntrouvable(error)) {
      return { ok: false, message: "Catégorie introuvable." };
    }
    throw error;
  }

  return {
    ok: true,
    message: actif ? "Catégorie activée." : "Catégorie désactivée.",
  };
}

export async function renommerCategorie(
  acteurId: string,
  id: string,
  nom: string,
): Promise<ResultatReglage> {
  const propre = nom.trim().replace(/\s+/g, " ");
  const doublon = await prisma.categorieDepense.findFirst({
    where: {
      nom: { equals: propre, mode: "insensitive" },
      NOT: { id },
    },
    select: { id: true },
  });
  if (doublon) {
    return { ok: false, message: "Cette catégorie existe déjà." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const avant = await tx.categorieDepense.findUniqueOrThrow({
        where: { id },
        select: { nom: true },
      });
      if (avant.nom === propre) {
        return;
      }
      const categorie = await tx.categorieDepense.update({
        where: { id },
        data: { nom: propre },
      });
      await auditer(tx, acteurId, "CATEGORIE_MODIFIEE", "CategorieDepense", categorie.id, {
        nom: categorie.nom,
        avant: avant.nom,
      });
    });
  } catch (error) {
    if (estIntrouvable(error)) {
      return { ok: false, message: "Catégorie introuvable." };
    }
    if (estDoublon(error)) {
      return { ok: false, message: "Cette catégorie existe déjà." };
    }
    throw error;
  }

  return { ok: true, message: "Catégorie renommée." };
}

export async function supprimerCategorie(
  acteurId: string,
  id: string,
): Promise<ResultatReglage> {
  const categorie = await prisma.categorieDepense.findUnique({
    where: { id },
    select: {
      id: true,
      nom: true,
      _count: { select: { depenses: true } },
    },
  });
  if (!categorie) {
    return { ok: false, message: "Catégorie introuvable." };
  }
  if (categorie._count.depenses > 0) {
    return {
      ok: false,
      message:
        "Impossible de supprimer : des dépenses l'utilisent. Désactivez-la.",
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.categorieDepense.delete({ where: { id } });
      await auditer(tx, acteurId, "CATEGORIE_SUPPRIMEE", "CategorieDepense", id, {
        nom: categorie.nom,
      });
    });
  } catch (error) {
    if (estIntrouvable(error)) {
      return { ok: false, message: "Catégorie introuvable." };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return {
        ok: false,
        message:
          "Impossible de supprimer : des dépenses l'utilisent. Désactivez-la.",
      };
    }
    throw error;
  }

  return { ok: true, message: "Catégorie supprimée." };
}

export async function modifierRole(
  acteurId: string,
  membreId: string,
  role: RoleGerable,
  attribuer: boolean,
): Promise<ResultatReglage> {
  const rolePrisma = role as Role;

  try {
    return await prisma.$transaction(async (tx) => {
      const membre = await tx.membre.findUnique({
        where: { id: membreId },
        select: {
          id: true,
          roles: true,
          statut: true,
          pinLongueur: true,
          pinAChanger: true,
        },
      });
      if (!membre) return { ok: false, message: "Ce membre est introuvable." };
      if (attribuer && !STATUTS_ATTRIBUTION.includes(membre.statut)) {
        return { ok: false, message: "Ce compte ne peut pas recevoir de rôle." };
      }

      const avant = membre.roles.map(String);
      if (attribuer === avant.includes(role)) {
        return { ok: true, message: "Aucun changement." };
      }

      const nombreAdmins = await tx.membre.count({
        where: { roles: { has: Role.ADMIN } },
      });
      if (
        retraitDernierAdminInterdit(role, attribuer, avant.includes(role), nombreAdmins)
      ) {
        return {
          ok: false,
          message: "Il doit rester au moins un administrateur.",
        };
      }

      const apres = rolesApresAttribution(avant, role, attribuer);
      const pinAChanger = pinAChangerApresAttribution(
        avant,
        apres,
        membre.pinLongueur,
        membre.pinAChanger,
      );
      const majCotisant =
        role === "COACH" ? { cotisant: !attribuer } : {};

      await tx.membre.update({
        where: { id: membre.id },
        data: {
          roles: apres as Role[],
          pinAChanger,
          ...majCotisant,
        },
      });
      await auditer(tx, acteurId, "ROLE_MODIFIE", "Membre", membre.id, {
        role: rolePrisma,
        attribuer,
        pinAChanger,
        ...(role === "COACH" ? { cotisant: !attribuer } : {}),
      });

      if (role === "COACH") {
        await recalculerMembre(membre.id, tx);
      }

      if (pinAChanger && !membre.pinAChanger) {
        return {
          ok: true,
          message:
            "Rôle attribué. Ce compte devra choisir un code à 6 chiffres à sa prochaine connexion.",
        };
      }
      return {
        ok: true,
        message: attribuer ? "Rôle attribué." : "Rôle retiré.",
      };
    });
  } catch (error) {
    console.error(error);
    return { ok: false, message: "Le rôle n'a pas pu être modifié." };
  }
}
