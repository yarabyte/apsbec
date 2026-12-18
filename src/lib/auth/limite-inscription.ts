import {
  FENETRE_INSCRIPTION_MS,
  LIMITE_INSCRIPTIONS,
} from "@/lib/auth/constantes";

export type Limiteur = {
  consommer: (cle: string, maintenant: number) => boolean;
};

export function creerLimiteur(fenetreMs: number, maximum: number): Limiteur {
  const seaux = new Map<string, number[]>();

  return {
    consommer(cle, maintenant) {
      const recents = (seaux.get(cle) ?? []).filter(
        (horodatage) => maintenant - horodatage < fenetreMs,
      );

      if (recents.length >= maximum) {
        seaux.set(cle, recents);
        return false;
      }

      recents.push(maintenant);
      seaux.set(cle, recents);
      return true;
    },
  };
}

const globalLimite = globalThis as unknown as {
  limiteInscriptionApsbec?: Limiteur;
};

export function limiteurInscription(): Limiteur {
  globalLimite.limiteInscriptionApsbec ??= creerLimiteur(
    FENETRE_INSCRIPTION_MS,
    LIMITE_INSCRIPTIONS,
  );
  return globalLimite.limiteInscriptionApsbec;
}
