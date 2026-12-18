import { StatutMembre } from "@prisma/client";

import { BLOCAGE_MS, ECHECS_AVANT_BLOCAGE } from "@/lib/auth/constantes";

export type MajConnexion = {
  echecsConnexion: number;
  bloqueJusqua: Date | null;
};

export type DecisionConnexion =
  | { type: "identifiants"; maj: MajConnexion }
  | { type: "bloque"; maj?: MajConnexion }
  | { type: "en_attente"; maj: MajConnexion }
  | { type: "interdit"; maj: MajConnexion }
  | { type: "autorise"; maj: MajConnexion };

const remiseAZero: MajConnexion = { echecsConnexion: 0, bloqueJusqua: null };

export function evaluerConnexion(entree: {
  pinCorrect: boolean;
  statut: StatutMembre;
  echecsConnexion: number;
  bloqueJusqua: Date | null;
  maintenant: Date;
}): DecisionConnexion {
  const maintenant = entree.maintenant.getTime();

  if (entree.bloqueJusqua && entree.bloqueJusqua.getTime() > maintenant) {
    return { type: "bloque" };
  }

  const echecsDepart =
    entree.bloqueJusqua && entree.bloqueJusqua.getTime() <= maintenant
      ? 0
      : entree.echecsConnexion;

  if (!entree.pinCorrect) {
    const echecs = echecsDepart + 1;
    if (echecs >= ECHECS_AVANT_BLOCAGE) {
      return {
        type: "bloque",
        maj: {
          echecsConnexion: echecs,
          bloqueJusqua: new Date(maintenant + BLOCAGE_MS),
        },
      };
    }

    return {
      type: "identifiants",
      maj: { echecsConnexion: echecs, bloqueJusqua: null },
    };
  }

  if (entree.statut === StatutMembre.EN_ATTENTE) {
    return { type: "en_attente", maj: remiseAZero };
  }

  if (
    entree.statut === StatutMembre.REFUSE ||
    entree.statut === StatutMembre.DEMISSIONNAIRE
  ) {
    return { type: "interdit", maj: remiseAZero };
  }

  return { type: "autorise", maj: remiseAZero };
}
