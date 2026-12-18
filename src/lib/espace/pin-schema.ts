import { z } from "zod";

export function messageNouveauPin(sixChiffres: boolean): string {
  return sixChiffres
    ? "Le nouveau code doit contenir 6 chiffres."
    : "Le nouveau code doit contenir 4 à 6 chiffres.";
}

export function creerSchemaChangementPin(sixChiffres: boolean) {
  return z
    .object({
      ancien: z
        .string()
        .regex(/^\d{4,6}$/, "L'ancien code doit contenir 4 à 6 chiffres."),
      nouveau: z
        .string()
        .regex(sixChiffres ? /^\d{6}$/ : /^\d{4,6}$/, messageNouveauPin(sixChiffres)),
      confirmation: z.string(),
    })
    .superRefine((valeur, ctx) => {
      if (valeur.nouveau !== valeur.confirmation) {
        ctx.addIssue({
          code: "custom",
          path: ["confirmation"],
          message: "Les deux codes ne correspondent pas.",
        });
      }
      if (valeur.ancien === valeur.nouveau) {
        ctx.addIssue({
          code: "custom",
          path: ["nouveau"],
          message: "Choisissez un code différent de l'ancien.",
        });
      }
    });
}
