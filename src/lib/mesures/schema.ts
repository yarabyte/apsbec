import { TypeMesure } from "@prisma/client";
import { z } from "zod";

import { addDays, parseIsoDate } from "@/lib/dates";
import { BORNES, TYPES_MESURE, parserSaisie } from "@/lib/mesures/unites";

const NOTE_MAX = 120;

export function creerSchemaAjoutMesure(aujourdhui: Date) {
  const plusTot = addDays(aujourdhui, -730);

  return z
    .object({
      type: z.enum(TYPES_MESURE, { error: "Choisissez un type de mesure." }),
      date: z.string().min(1, "Indiquez la date."),
      valeur: z.string().min(1, "Indiquez la valeur."),
      note: z.string().trim().max(NOTE_MAX, "La note est trop longue."),
    })
    .superRefine((donnees, ctx) => {
      const date = parseIsoDate(donnees.date);
      if (!date) {
        ctx.addIssue({
          code: "custom",
          path: ["date"],
          message: "Date invalide.",
        });
        return;
      }
      if (date.getTime() > aujourdhui.getTime()) {
        ctx.addIssue({
          code: "custom",
          path: ["date"],
          message: "La date ne peut pas être dans le futur.",
        });
      }
      if (date.getTime() < plusTot.getTime()) {
        ctx.addIssue({
          code: "custom",
          path: ["date"],
          message: "La date est trop ancienne.",
        });
      }

      const stockee = parserSaisie(donnees.type, donnees.valeur);
      if (stockee === null) {
        ctx.addIssue({
          code: "custom",
          path: ["valeur"],
          message:
            donnees.type === TypeMesure.POIDS
              ? "Indiquez un poids valide (ex. 72 ou 72,5)."
              : "Indiquez un nombre entier de centimètres.",
        });
        return;
      }
      const bornes = BORNES[donnees.type];
      if (stockee < bornes.min || stockee > bornes.max) {
        ctx.addIssue({
          code: "custom",
          path: ["valeur"],
          message: "Cette valeur est hors des bornes acceptées.",
        });
      }
    });
}

export type SaisieMesure = z.infer<ReturnType<typeof creerSchemaAjoutMesure>>;

export type MesureParsee = {
  type: TypeMesure;
  datePrise: Date;
  valeur: number;
  note: string | null;
};

/** Convertit une saisie déjà validée en valeurs stockables. */
export function parserAjoutMesure(donnees: SaisieMesure): MesureParsee {
  const datePrise = parseIsoDate(donnees.date);
  const valeur = parserSaisie(donnees.type, donnees.valeur);
  if (!datePrise || valeur === null) {
    throw new Error("Saisie de mesure invalide.");
  }
  return {
    type: donnees.type,
    datePrise,
    valeur,
    note: donnees.note.trim() || null,
  };
}

export const schemaRetraitMesure = z.object({
  id: z.string().min(1, "Mesure introuvable."),
});
