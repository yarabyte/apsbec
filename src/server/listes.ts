import type { TarifLedger } from "@/lib/ledger/types";
import { parseIsoDate, toIsoDate } from "@/lib/dates";
import {
  decouperMessages,
  texteListeCotisations,
  texteListeExceptionnelle,
  type CotisationListe,
  type TypeCotisationListe,
} from "@/lib/whatsapp/liste";
import { prisma } from "@/lib/db";
import { chargerTousLesEtats } from "@/server/ledger-service";

export type OngletListe = "cotisations" | "exceptionnelles";

export type OptionCotisation = {
  id: string;
  titre: string;
  cloturee: boolean;
};

export type VueListes = {
  onglet: OngletListe;
  date: string;
  cotisationId: string | null;
  options: OptionCotisation[];
  texte: string | null;
  messages: string[];
  information: string | null;
  erreur: string | null;
};

const MESSAGES_CONNUS = new Set([
  "Réglages introuvables.",
  "Réglages incomplets.",
  "Tarif inconnu.",
  "Tarif incomplet.",
  "Date invalide.",
  "Aucun tarif d'inscription en vigueur pour ce mois.",
  "Aucun tarif de mensualité en vigueur pour ce mois.",
]);

function lireTexte(valeur: string | string[] | undefined): string | undefined {
  return typeof valeur === "string" ? valeur : undefined;
}

function lireOnglet(valeur: string | undefined): OngletListe {
  return valeur === "exceptionnelles" ? "exceptionnelles" : "cotisations";
}

function messageErreur(error: unknown): string {
  if (error instanceof Error && MESSAGES_CONNUS.has(error.message)) {
    return error.message;
  }
  return "La liste n'a pas pu être générée.";
}

function estType(valeur: string): valeur is TypeCotisationListe {
  return valeur === "FIXE_TOUS" || valeur === "FIXE_CHOISIS" || valeur === "LIBRE";
}

export async function chargerVueListes(
  recherche: {
    date?: string | string[];
    onglet?: string | string[];
    cotisation?: string | string[];
  },
  aujourdhui: Date,
): Promise<VueListes> {
  const demandee = parseIsoDate(lireTexte(recherche.date) ?? "");
  const dateRef = demandee ?? aujourdhui;
  const onglet = lireOnglet(lireTexte(recherche.onglet));
  const cotisationDemandee = lireTexte(recherche.cotisation) ?? null;

  const [reglages, tarifs, optionsBrutes] = await Promise.all([
    prisma.reglages.findUnique({
      where: { id: 1 },
      select: { nomAssociation: true, telephoneTresorier: true },
    }),
    prisma.tarif.findMany({
      select: { type: true, montant: true, dateEffet: true },
    }),
    prisma.cotisationExceptionnelle.findMany({
      orderBy: [{ cloturee: "asc" }, { titre: "asc" }],
      select: { id: true, titre: true, cloturee: true },
    }),
  ]);

  const options: OptionCotisation[] = optionsBrutes.map((option) => ({
    id: option.id,
    titre: option.titre,
    cloturee: option.cloturee,
  }));
  const choisie =
    options.find((option) => option.id === cotisationDemandee) ?? options[0] ?? null;

  const vue: VueListes = {
    onglet,
    date: toIsoDate(dateRef),
    cotisationId: choisie?.id ?? null,
    options,
    texte: null,
    messages: [],
    information: null,
    erreur: null,
  };

  if (onglet === "cotisations") {
    try {
      const etats = await chargerTousLesEtats(dateRef);
      const tarifsLedger: TarifLedger[] = tarifs.map((tarif) => ({
        type: tarif.type,
        montant: tarif.montant,
        dateEffet: tarif.dateEffet,
      }));
      vue.texte = texteListeCotisations(
        etats.map((membre) => ({
          nom: membre.nom,
          prenom: membre.prenom,
          statut: membre.statut,
          pastille: membre.pastille,
          montantDu: membre.montantDu,
          retardMois: membre.etat.retardMois,
          avanceMois: membre.etat.avanceMois,
          inscriptionAnneePayee: membre.etat.inscriptionAnneePayee,
        })),
        {
          nomAssociation: reglages?.nomAssociation,
          telephoneTresorier: reglages?.telephoneTresorier,
        },
        tarifsLedger,
        dateRef,
      );
      vue.messages = decouperMessages(vue.texte);
    } catch (error) {
      vue.erreur = messageErreur(error);
    }
    return vue;
  }

  if (!choisie) {
    vue.information = "Aucune cotisation exceptionnelle pour le moment.";
    return vue;
  }

  const cotisation = await prisma.cotisationExceptionnelle.findUnique({
    where: { id: choisie.id },
    select: {
      titre: true,
      type: true,
      montant: true,
      objectif: true,
      dateLimite: true,
      participants: {
        select: {
          membre: {
            select: { id: true, nom: true, prenom: true, statut: true },
          },
        },
      },
      versements: {
        where: { annule: false },
        select: { membreId: true, montant: true, date: true },
      },
    },
  });

  if (!cotisation || !estType(cotisation.type)) {
    vue.erreur = "Cette cotisation est introuvable.";
    vue.cotisationId = null;
    return vue;
  }

  const donnees: CotisationListe = {
    titre: cotisation.titre,
    type: cotisation.type,
    montant: cotisation.montant,
    dateLimite: cotisation.dateLimite,
    objectif: cotisation.objectif,
    nomAssociation: reglages?.nomAssociation,
  };
  vue.texte = texteListeExceptionnelle(
    donnees,
    cotisation.participants.map((participation) => ({
      id: participation.membre.id,
      nom: participation.membre.nom,
      prenom: participation.membre.prenom,
      statut: participation.membre.statut,
    })),
    cotisation.versements.map((versement) => ({
      membreId: versement.membreId,
      montant: versement.montant,
      date: versement.date,
    })),
    dateRef,
  );
  vue.messages = decouperMessages(vue.texte);
  return vue;
}
