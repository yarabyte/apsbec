import { z } from "zod";

import {
  DELAI_ENCAISSEMENT_JOURS,
  MONTANT_MAX,
  MOTIF_ANNULATION_MIN,
} from "@/lib/encaissement/constantes";
import { addDays, parseIsoDate } from "@/lib/dates";

export {
  CIBLE_COTISATION,
  DELAI_ENCAISSEMENT_JOURS,
  MONTANT_MAX,
  MOTIF_ANNULATION_MIN,
} from "@/lib/encaissement/constantes";

const modePaiement = z.enum(["ESPECES", "MOBILE_MONEY"]);

const pour = z
  .string()
  .trim()
  .min(1, "Choisissez la destination.")
  .max(80, "Destination invalide.");

const montant = z
  .number()
  .int("Indiquez un montant entier.")
  .positive("Indiquez un montant.")
  .max(MONTANT_MAX, "Le montant est trop élevé.");

function controlerDate(
  valeur: string,
  aujourdhui: Date,
  ctx: z.RefinementCtx,
): void {
  const date = parseIsoDate(valeur);
  if (!date) {
    ctx.addIssue({
      code: "custom",
      path: ["date"],
      message: "Indiquez une date valide.",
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

  const plusTot = addDays(aujourdhui, -DELAI_ENCAISSEMENT_JOURS);
  if (date.getTime() < plusTot.getTime()) {
    ctx.addIssue({
      code: "custom",
      path: ["date"],
      message: "La date ne peut pas remonter à plus de 60 jours.",
    });
  }
}

export function creerSchemaApercu(aujourdhui: Date) {
  return z
    .object({
      membreId: z.string().trim().min(1, "Choisissez un membre."),
      montant,
      date: z.string().trim().min(1, "Indiquez la date."),
      pour,
    })
    .superRefine((valeur, ctx) => {
      controlerDate(valeur.date, aujourdhui, ctx);
    });
}

export function creerSchemaEncaissement(aujourdhui: Date) {
  return z
    .object({
      membreId: z.string().trim().min(1, "Choisissez un membre."),
      pour,
      montant,
      mode: modePaiement,
      reference: z.string().trim().max(80, "La référence est trop longue."),
      date: z.string().trim().min(1, "Indiquez la date."),
      jeton: z
        .string()
        .trim()
        .min(20, "Jeton invalide.")
        .max(80, "Jeton invalide."),
    })
    .superRefine((valeur, ctx) => {
      if (valeur.mode === "MOBILE_MONEY" && valeur.reference.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["reference"],
          message: "Indiquez la référence Mobile Money.",
        });
      }
      controlerDate(valeur.date, aujourdhui, ctx);
    });
}

export const schemaAnnulation = z.object({
  versementId: z.string().trim().min(1),
  motif: z
    .string()
    .trim()
    .min(
      MOTIF_ANNULATION_MIN,
      "Le motif doit contenir au moins 10 caractères.",
    )
    .max(500, "Le motif est trop long."),
});

export type ResultatApercu =
  | { ok: true; texte: string }
  | { ok: false; message: string };

export type ResultatEncaissement =
  | { ok: true; versementId: string }
  | { ok: false; message?: string; champs?: Record<string, string> };

export type ResultatAnnulation =
  | { ok: true; texte: string; lien: string | null }
  | { ok: false; message?: string; champs?: Record<string, string> };
