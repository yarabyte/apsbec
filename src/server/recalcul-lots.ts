import { StatutMembre } from "@prisma/client";

import { prisma } from "@/lib/db";
import { TAILLE_LOT, decouperLots } from "@/lib/reglages/recalcul";
import { recalculerMembre } from "@/server/ledger-service";

const STATUTS_ROSTER: StatutMembre[] = [
  StatutMembre.ACTIF,
  StatutMembre.SUSPENDU,
  StatutMembre.DEMISSIONNAIRE,
];

export type BilanRecalcul = {
  membres: number;
  lots: number;
  dureeMs: number;
};

async function identifiantsARecalculer(): Promise<string[]> {
  const lignes = await prisma.membre.findMany({
    where: {
      moisAdhesion: { not: null },
      statut: { in: STATUTS_ROSTER },
    },
    select: { id: true },
    orderBy: { id: "asc" },
  });
  return lignes.map((ligne) => ligne.id);
}

export async function recalculerImputationsParLots(options?: {
  ids?: readonly string[];
  maintenant?: () => number;
}): Promise<BilanRecalcul> {
  const ids = [...new Set(options?.ids ?? (await identifiantsARecalculer()))];
  const lots = decouperLots(ids, TAILLE_LOT);
  const horloge = options?.maintenant ?? Date.now;
  const debut = horloge();

  for (const lot of lots) {
    await prisma.$transaction(
      async (tx) => {
        for (const id of lot) {
          await recalculerMembre(id, tx);
        }
      },
      { timeout: 60_000 },
    );
  }

  return {
    membres: ids.length,
    lots: lots.length,
    dureeMs: Math.max(0, horloge() - debut),
  };
}
