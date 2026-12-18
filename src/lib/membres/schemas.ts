import { z } from "zod";

import { dateReprise } from "@/lib/membres/reprise";
import { parseMontant } from "@/lib/money";

const MONTANT_MAX = 100_000_000;

export const schemaValidation = z
  .object({
    membreId: z.string().trim().min(1),
    ancien: z.boolean(),
    mois: z.string().trim(),
    annee: z.string().trim(),
    sensSolde: z.enum(["dette", "avance"]),
    solde: z.string().trim(),
  })
  .superRefine((valeur, ctx) => {
    if (!valeur.ancien) {
      const annee = Number(valeur.annee);
      const mois = Number(valeur.mois);
      if (!Number.isInteger(annee) || annee < 2020 || annee > 2100) {
        ctx.addIssue({
          code: "custom",
          path: ["annee"],
          message: "Choisissez une année.",
        });
      }
      if (!Number.isInteger(mois) || mois < 1 || mois > 12) {
        ctx.addIssue({
          code: "custom",
          path: ["mois"],
          message: "Choisissez un mois.",
        });
      }
      return;
    }

    if (valeur.solde === "") return;

    try {
      const montant = parseMontant(valeur.solde);
      if (montant > MONTANT_MAX) {
        ctx.addIssue({
          code: "custom",
          path: ["solde"],
          message: "Le montant est trop élevé.",
        });
      }
    } catch {
      ctx.addIssue({
        code: "custom",
        path: ["solde"],
        message: "Indiquez un montant entier.",
      });
    }
  });

export const schemaRefus = z.object({
  membreId: z.string().trim().min(1),
  motif: z
    .string()
    .trim()
    .min(1, "Indiquez le motif du refus.")
    .max(500, "Le motif est trop long."),
});

export function moisAdhesionDepuis(valeur: {
  ancien: boolean;
  annee: string;
  mois: string;
}): Date {
  if (valeur.ancien) return dateReprise();
  return new Date(Date.UTC(Number(valeur.annee), Number(valeur.mois) - 1, 1));
}

export { soldeDepuisSaisie } from "@/lib/membres/saisie-solde";
