import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { EcranCaisse } from "@/components/caisse/ecran-caisse";
import { ROLES_BUREAU } from "@/lib/auth/roles";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { chargerCaisse } from "@/server/caisse";

export const metadata: Metadata = {
  title: "Caisse",
};

export default async function PageCaisse({
  searchParams,
}: {
  searchParams: Promise<{ mois?: string | string[] }>;
}) {
  const session = await requireRole(...ROLES_BUREAU);
  const params = await searchParams;
  const mois = typeof params.mois === "string" ? params.mois : undefined;
  const vue = await chargerCaisse(mois, todayDouala());

  return (
    <EcranCaisse
      vue={vue}
      peutSaisir={session.membre.roles.includes(Role.TRESORIER)}
    />
  );
}
