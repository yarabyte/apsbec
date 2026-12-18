import { TypeMesure } from "@prisma/client";

import { prisma } from "@/lib/db";
import {
  LIBELLES_TYPE,
  formaterValeur,
  libelleVariation,
  valeurAffichee,
} from "@/lib/mesures/unites";
import { textePartageMesures } from "@/lib/whatsapp/mesures";

export type MesureAffichee = {
  id: string;
  type: TypeMesure;
  valeur: number;
  valeurTexte: string;
  datePrise: Date;
  note: string | null;
};

export type CarnetMesures = {
  type: TypeMesure;
  libelleType: string;
  mesures: MesureAffichee[];
  pointsGraphique: { date: Date; valeur: number }[];
  derniere: MesureAffichee | null;
  variation: string | null;
  textePartage: string;
};

function mapperMesure(mesure: {
  id: string;
  type: TypeMesure;
  valeur: number;
  datePrise: Date;
  note: string | null;
}): MesureAffichee {
  return {
    id: mesure.id,
    type: mesure.type,
    valeur: mesure.valeur,
    valeurTexte: formaterValeur(mesure.type, mesure.valeur),
    datePrise: mesure.datePrise,
    note: mesure.note,
  };
}

export async function chargerCarnetMesures(
  membreId: string,
  type: TypeMesure,
  nomAssociation = "APSBEC",
): Promise<CarnetMesures> {
  const lignes = await prisma.mesure.findMany({
    where: { membreId, type },
    orderBy: [{ datePrise: "desc" }, { creeLe: "desc" }],
  });

  const mesures = lignes.map(mapperMesure);
  const pointsGraphique = [...mesures]
    .reverse()
    .map((mesure) => ({
      date: mesure.datePrise,
      valeur: valeurAffichee(type, mesure.valeur),
    }));

  const derniere = mesures[0] ?? null;
  const precedente = mesures[1] ?? null;
  const variation =
    derniere && precedente
      ? libelleVariation(type, derniere.valeur, precedente.valeur)
      : null;

  return {
    type,
    libelleType: LIBELLES_TYPE[type],
    mesures,
    pointsGraphique,
    derniere,
    variation,
    textePartage: textePartageMesures(
      type,
      mesures.map((mesure) => ({
        date: mesure.datePrise,
        valeur: mesure.valeur,
      })),
      nomAssociation,
    ),
  };
}

export async function ajouterMesure(
  membreId: string,
  donnees: {
    type: TypeMesure;
    valeur: number;
    datePrise: Date;
    note: string | null;
  },
): Promise<{ ok: true; id: string }> {
  const mesure = await prisma.mesure.create({
    data: {
      membreId,
      type: donnees.type,
      valeur: donnees.valeur,
      datePrise: donnees.datePrise,
      note: donnees.note,
    },
    select: { id: true },
  });
  return { ok: true, id: mesure.id };
}

export async function retirerMesure(
  membreId: string,
  mesureId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const mesure = await prisma.mesure.findUnique({
    where: { id: mesureId },
    select: { id: true, membreId: true },
  });
  if (!mesure || mesure.membreId !== membreId) {
    return { ok: false, message: "Mesure introuvable." };
  }
  await prisma.mesure.delete({ where: { id: mesureId } });
  return { ok: true };
}
