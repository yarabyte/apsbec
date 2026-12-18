import { z } from "zod";

import { parseIsoDate } from "@/lib/dates";

export const MONTANT_MAX_DEPENSE = 100_000_000;

const montant = z
  .number()
  .int("Indiquez un montant entier.")
  .positive("Indiquez un montant.")
  .max(MONTANT_MAX_DEPENSE, "Le montant est trop élevé.");

export function creerSchemaDepense(aujourdhui: Date) {
  return z
    .object({
      montant,
      categorieId: z.string().trim().min(1, "Choisissez une catégorie."),
      motif: z
        .string()
        .trim()
        .min(1, "Indiquez le motif.")
        .max(500, "Le motif est trop long."),
      date: z.string().trim().min(1, "Indiquez la date."),
    })
    .superRefine((valeur, ctx) => {
      const date = parseIsoDate(valeur.date);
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
    });
}

export const schemaDecisionDepense = z.object({
  depenseId: z.string().trim().min(1, "Dépense introuvable."),
});

export const schemaRejetDepense = z.object({
  depenseId: z.string().trim().min(1, "Dépense introuvable."),
  motif: z
    .string()
    .trim()
    .min(1, "Indiquez le motif du rejet.")
    .max(500, "Le motif est trop long."),
});

export type ResultatAction =
  | { ok: true }
  | { ok: false; message?: string; champs?: Record<string, string> };
