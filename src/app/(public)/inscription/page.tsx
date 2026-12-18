import type { Metadata } from "next";

import { FormulaireInscription } from "@/components/auth/formulaire-inscription";
import { todayDouala } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Inscription",
};

export default function PageInscription() {
  const aujourdhui = todayDouala();

  return (
    <FormulaireInscription
      anneeCourante={aujourdhui.getUTCFullYear()}
      aujourdhui={aujourdhui.toISOString()}
    />
  );
}
