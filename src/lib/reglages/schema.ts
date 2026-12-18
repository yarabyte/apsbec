import { z } from "zod";

import { parseMontant } from "@/lib/money";
import { normalizePhone } from "@/lib/phone";
import { ROLES_GERABLES } from "@/lib/reglages/roles";
import {
  dateEffetAutorisee,
  lireMoisEffet,
  type TypeTarif,
} from "@/lib/reglages/tarifs";

export const MONTANT_MAX_TARIF = 10_000_000;
export const SOLDE_MAX_CAISSE = 1_000_000_000;
export const MOTIF_MIN = 10;

export type ResultatReglage =
  | { ok: true; message: string }
  | { ok: false; message?: string; champs?: Record<string, string> };

function montantPositif(valeur: string, ctx: z.RefinementCtx): number | null {
  try {
    const nombre = parseMontant(valeur);
    if (nombre <= 0) {
      ctx.addIssue({ code: "custom", message: "Indiquez un montant." });
      return null;
    }
    if (nombre > MONTANT_MAX_TARIF) {
      ctx.addIssue({ code: "custom", message: "Le montant est trop élevé." });
      return null;
    }
    return nombre;
  } catch {
    ctx.addIssue({ code: "custom", message: "Indiquez un montant entier." });
    return null;
  }
}

export function creerSchemaTarif(aujourdhui: Date) {
  return z
    .object({
      type: z.enum(["INSCRIPTION", "MENSUALITE"], {
        error: "Choisissez le type de tarif.",
      }),
      montant: z.string(),
      mois: z.string().trim().min(1, "Choisissez le mois d'effet."),
    })
    .superRefine((valeur, ctx) => {
      montantPositif(valeur.montant, ctx);
      const date = lireMoisEffet(valeur.mois);
      if (!date || !dateEffetAutorisee(date, aujourdhui)) {
        ctx.addIssue({
          code: "custom",
          path: ["mois"],
          message: "La date d'effet doit être le 1er d'un mois à venir.",
        });
      }
    });
}

export type SaisieTarif = {
  type: TypeTarif;
  montant: number;
  dateEffet: Date;
};

export function lireSaisieTarif(
  valeur: { type: TypeTarif; montant: string; mois: string },
): SaisieTarif {
  return {
    type: valeur.type,
    montant: parseMontant(valeur.montant),
    dateEffet: lireMoisEffet(valeur.mois) ?? new Date(Date.UTC(1970, 0, 1)),
  };
}

export const schemaPaiement = z
  .object({
    jourLimite: z
      .number()
      .int("Indiquez un jour entier.")
      .min(1, "Le jour limite est entre 1 et 28.")
      .max(28, "Le jour limite est entre 1 et 28."),
    seuilRetardMois: z
      .number()
      .int("Indiquez un nombre de mois entier.")
      .min(1, "Le seuil est entre 1 et 12 mois.")
      .max(12, "Le seuil est entre 1 et 12 mois."),
    telephone: z.string().trim().min(1, "Indiquez le numéro du trésorier."),
  })
  .superRefine((valeur, ctx) => {
    try {
      normalizePhone(valeur.telephone);
    } catch {
      ctx.addIssue({
        code: "custom",
        path: ["telephone"],
        message: "Indiquez un numéro WhatsApp valide.",
      });
    }
  });

export const schemaCaisse = z
  .object({
    soldeInitial: z.string(),
    motif: z
      .string()
      .trim()
      .min(MOTIF_MIN, `Indiquez un motif d'au moins ${MOTIF_MIN} caractères.`)
      .max(500, "Le motif est trop long."),
  })
  .superRefine((valeur, ctx) => {
    try {
      const nombre = parseMontant(valeur.soldeInitial);
      if (nombre > SOLDE_MAX_CAISSE) {
        ctx.addIssue({
          code: "custom",
          path: ["soldeInitial"],
          message: "Le montant est trop élevé.",
        });
      }
    } catch {
      ctx.addIssue({
        code: "custom",
        path: ["soldeInitial"],
        message: "Indiquez un montant entier, zéro ou plus.",
      });
    }
  });

export const schemaCategorie = z.object({
  nom: z
    .string()
    .trim()
    .min(2, "Indiquez le nom de la catégorie.")
    .max(80, "Le nom est trop long."),
});

export const schemaBasculeCategorie = z.object({
  id: z.string().trim().min(1, "Catégorie introuvable."),
  actif: z.boolean(),
});

export const schemaRenommerCategorie = z.object({
  id: z.string().trim().min(1, "Catégorie introuvable."),
  nom: z
    .string()
    .trim()
    .min(2, "Indiquez le nom de la catégorie.")
    .max(80, "Le nom est trop long."),
});

export const schemaSupprimerCategorie = z.object({
  id: z.string().trim().min(1, "Catégorie introuvable."),
});

export const schemaRole = z.object({
  membreId: z.string().trim().min(1, "Choisissez un membre."),
  role: z.enum(ROLES_GERABLES, { error: "Choisissez un rôle." }),
  attribuer: z.boolean(),
});
