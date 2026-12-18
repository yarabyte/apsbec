import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Role } from "@prisma/client";

import { EcranSituation } from "@/components/espace/ecran-situation";
import { requireRole } from "@/lib/auth/session";
import { todayDouala } from "@/lib/dates";
import { chargerEspaceSituation } from "@/server/espace-membre";

export const metadata: Metadata = {
  title: "Ma situation",
};

export default async function PageMaSituation() {
  const session = await requireRole(Role.MEMBRE);
  const espace = await chargerEspaceSituation(
    session.membre.id,
    todayDouala(),
  );
  if (!espace) notFound();

  return <EcranSituation espace={espace} />;
}
