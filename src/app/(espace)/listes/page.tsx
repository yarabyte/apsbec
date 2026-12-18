import type { Metadata } from "next";

import { EcranListes } from "@/components/listes/ecran-listes";
import { ROLES_BUREAU } from "@/lib/auth/roles";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { chargerVueListes } from "@/server/listes";

export const metadata: Metadata = {
  title: "Listes",
};

export default async function PageListes({
  searchParams,
}: {
  searchParams: Promise<{
    date?: string | string[];
    onglet?: string | string[];
    cotisation?: string | string[];
  }>;
}) {
  await requireRole(...ROLES_BUREAU);
  const params = await searchParams;
  const vue = await chargerVueListes(params, todayDouala());
  return <EcranListes vue={vue} />;
}
