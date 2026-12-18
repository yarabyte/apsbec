import { z } from "zod";

import { dateNaissance } from "@/lib/auth/naissance";
import { normalizePhone } from "@/lib/phone";

export {
  ANNEES_NAISSANCE_MIN,
  MOIS_NAISSANCE,
  dateNaissance,
} from "@/lib/auth/naissance";

export function creerSchemaInscription(aujourdhui: Date) {
  return z
    .object({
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
      pin: z
        .string()
        .regex(/^\d{4,6}$/, "Le code doit contenir 4 à 6 chiffres."),
      confirmation: z.string().min(1, "Confirmez le code."),
      consentement: z.boolean().refine((valeur) => valeur, {
        message: "Cochez la case pour continuer.",
      }),
      site: z.string(),
    })
    .superRefine((valeur, ctx) => {
      if (valeur.pin !== valeur.confirmation) {
        ctx.addIssue({
          code: "custom",
          path: ["confirmation"],
          message: "Les deux codes ne correspondent pas.",
        });
      }

      try {
        normalizePhone(valeur.telephone);
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["telephone"],
          message: "Indiquez un numéro WhatsApp valide.",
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

export const schemaConnexion = z.object({
  telephone: z.string().trim().min(1, "Indiquez le numéro WhatsApp."),
  pin: z.string().regex(/^\d{4,6}$/, "Le code doit contenir 4 à 6 chiffres."),
});

export function champsDepuisZod(error: z.ZodError): Record<string, string> {
  const champs: Record<string, string> = {};
  for (const issue of error.issues) {
    const cle = issue.path[0];
    if (typeof cle === "string" && !champs[cle]) {
      champs[cle] = issue.message;
    }
  }
  return champs;
}
