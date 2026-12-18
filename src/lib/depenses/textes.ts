import type { StatutDepense } from "@/lib/caisse/calcul";

export const LIBELLES_STATUT: Record<StatutDepense, string> = {
  A_VALIDER: "À valider",
  VALIDEE: "Validée",
  REJETEE: "Rejetée",
};
