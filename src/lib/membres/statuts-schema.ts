import { z } from "zod";

import { dateNaissance } from "@/lib/auth/naissance";
import { parseMontant } from "@/lib/money";
import { normalizePhone } from "@/lib/phone";

export const MOTIF_DEVERROUILLAGE_MIN = 10;
const MONTANT_MAX = 100_000_000;
const ANNEE_MIN = 2020;
const ANNEE_MAX = 2100;

export function dateMois(annee: string, mois: string): Date | null {
  if (!/^\d{4}$/.test(annee) || !/^(?:[1-9]|1[0-2])$/.test(mois)) return null;
  const y = Number(annee);
  const m = Number(mois);
  if (y < ANNEE_MIN || y > ANNEE_MAX) return null;
  return new Date(Date.UTC(y, m - 1, 1));
}

export const schemaSuspension = z
  .object({
    membreId: z.string().trim().min(1),
    moisDebut: z.string().trim().min(1, "Choisissez un mois."),
    anneeDebut: z.string().trim().min(1, "Choisissez une année."),
    sansFin: z.boolean(),
    moisFin: z.string().trim(),
    anneeFin: z.string().trim(),
    motif: z
      .string()
      .trim()
      .min(1, "Indiquez le motif.")
      .max(500, "Le motif est trop long."),
  })
  .superRefine((valeur, ctx) => {
    const debut = dateMois(valeur.anneeDebut, valeur.moisDebut);
    if (!debut) {
      ctx.addIssue({
        code: "custom",
        path: ["moisDebut"],
        message: "Choisissez le mois de début.",
      });
    }
    if (valeur.sansFin) return;

    const fin = dateMois(valeur.anneeFin, valeur.moisFin);
    if (!fin) {
      ctx.addIssue({
        code: "custom",
        path: ["moisFin"],
        message: "Choisissez le mois de fin.",
      });
      return;
    }
    if (debut && fin.getTime() < debut.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["moisFin"],
        message: "Le mois de fin est avant le mois de début.",
      });
    }
  });

export const schemaDemission = z
  .object({
    membreId: z.string().trim().min(1),
    mois: z.string().trim().min(1, "Choisissez un mois."),
    annee: z.string().trim().min(1, "Choisissez une année."),
  })
  .superRefine((valeur, ctx) => {
    if (!dateMois(valeur.annee, valeur.mois)) {
      ctx.addIssue({
        code: "custom",
        path: ["mois"],
        message: "Choisissez le mois de démission.",
      });
    }
  });

export const schemaMembreSeul = z.object({
  membreId: z.string().trim().min(1),
});

export function creerSchemaSolde(exigeMotif: boolean) {
  return z
    .object({
      membreId: z.string().trim().min(1),
      sens: z.enum(["dette", "avance"]),
      montant: z.string().trim().min(1, "Indiquez un montant."),
      motif: z.string().trim().max(500, "Le motif est trop long."),
    })
    .superRefine((valeur, ctx) => {
      try {
        const montant = parseMontant(valeur.montant);
        if (montant > MONTANT_MAX) {
          ctx.addIssue({
            code: "custom",
            path: ["montant"],
            message: "Le montant est trop élevé.",
          });
        }
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["montant"],
          message: "Indiquez un montant entier.",
        });
      }

      if (
        exigeMotif &&
        valeur.motif.length < MOTIF_DEVERROUILLAGE_MIN
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["motif"],
          message: `Indiquez un motif d'au moins ${MOTIF_DEVERROUILLAGE_MIN} caractères.`,
        });
      }
    });
}

export function creerSchemaIdentite(aujourdhui: Date) {
  return z
    .object({
      membreId: z.string().trim().min(1),
      nom: z
        .string()
        .trim()
        .min(1, "Indiquez le nom.")
        .max(80, "Le nom est trop long."),
      prenom: z
        .string()
        .trim()
        .min(1, "Indiquez le prénom.")
        .max(80, "Le prénom est trop long."),
      telephone: z.string().trim().min(1, "Indiquez le numéro WhatsApp."),
      jour: z.string().min(1, "Choisissez un jour."),
      mois: z.string().min(1, "Choisissez un mois."),
      annee: z.string().min(1, "Choisissez une année."),
    })
    .superRefine((valeur, ctx) => {
      try {
        normalizePhone(valeur.telephone);
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["telephone"],
          message: "Numéro de téléphone invalide.",
        });
      }

      const date = dateNaissance(
        Number(valeur.annee),
        Number(valeur.mois),
        Number(valeur.jour),
      );
      if (!date) {
        ctx.addIssue({
          code: "custom",
          path: ["jour"],
          message: "Cette date n'existe pas.",
        });
        return;
      }
      if (date.getTime() > aujourdhui.getTime()) {
        ctx.addIssue({
          code: "custom",
          path: ["jour"],
          message: "La date de naissance ne peut pas être dans le futur.",
        });
      }
    });
}

export type SaisieSuspension = z.infer<typeof schemaSuspension>;
export type SaisieDemission = z.infer<typeof schemaDemission>;
export type SaisieSolde = z.infer<ReturnType<typeof creerSchemaSolde>>;
export type SaisieIdentite = z.infer<ReturnType<typeof creerSchemaIdentite>>;
