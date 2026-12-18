import { z } from "zod";

import { parseIsoDate } from "@/lib/dates";
import { MONTANT_MAX } from "@/lib/encaissement/constantes";

import { TYPES_EXCEPTIONNELLE } from "./calcul";

export const TITRE_MAX = 120;

const montantSaisi = z
  .number()
  .int("Indiquez un montant entier.")
  .positive("Indiquez un montant.")
  .max(MONTANT_MAX, "Le montant est trop élevé.")
  .nullable();

export const schemaCreation = z
  .object({
    titre: z
      .string()
      .trim()
      .min(1, "Indiquez un titre.")
      .max(TITRE_MAX, "Le titre est trop long."),
    type: z.enum(TYPES_EXCEPTIONNELLE),
    montant: montantSaisi,
    objectif: montantSaisi,
    dateLimite: z.string().trim(),
    membreIds: z
      .array(z.string().trim().min(1))
      .max(500, "Trop de membres sélectionnés."),
  })
  .superRefine((valeur, ctx) => {
    if (/[\r\n]/.test(valeur.titre)) {
      ctx.addIssue({
        code: "custom",
        path: ["titre"],
        message: "Le titre ne peut pas contenir de retour à la ligne.",
      });
    }

    if (valeur.type === "LIBRE") {
      if (valeur.montant !== null) {
        ctx.addIssue({
          code: "custom",
          path: ["montant"],
          message: "Une collecte libre n'a pas de montant fixe.",
        });
      }
    } else if (valeur.montant === null) {
      ctx.addIssue({
        code: "custom",
        path: ["montant"],
        message: "Indiquez le montant.",
      });
    }

    if (valeur.type !== "LIBRE" && valeur.objectif !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["objectif"],
        message: "L'objectif concerne une collecte libre.",
      });
    }

    if (valeur.dateLimite.length > 0 && !parseIsoDate(valeur.dateLimite)) {
      ctx.addIssue({
        code: "custom",
        path: ["dateLimite"],
        message: "Indiquez une date valide.",
      });
    }

    if (valeur.type === "FIXE_CHOISIS") {
      if (valeur.membreIds.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["membreIds"],
          message: "Cochez au moins un membre.",
        });
      }
      if (new Set(valeur.membreIds).size !== valeur.membreIds.length) {
        ctx.addIssue({
          code: "custom",
          path: ["membreIds"],
          message: "Un membre est sélectionné deux fois.",
        });
      }
    }
  });

export const schemaParticipant = z.object({
  cotisationId: z.string().trim().min(1),
  membreId: z.string().trim().min(1),
});

export const schemaCloture = z.object({
  cotisationId: z.string().trim().min(1),
});

export { lireMontantSaisi } from "@/lib/exceptionnelles/montant";
