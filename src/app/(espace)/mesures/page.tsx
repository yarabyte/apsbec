import type { Metadata } from "next";
import { Role } from "@prisma/client";

import {
  EcranMesures,
  typeDepuisRecherche,
} from "@/components/mesures/ecran-mesures";
import { requireRole } from "@/lib/auth/session";
import { todayDouala, toIsoDate } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { chargerCarnetMesures } from "@/server/mesures";

export const metadata: Metadata = {
  title: "Mesures",
};

export default async function PageMesures({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[] }>;
}) {
  const session = await requireRole(Role.MEMBRE);
  const params = await searchParams;
  const type = typeDepuisRecherche(params.type);
  const aujourdhui = todayDouala();

  const reglages = await prisma.reglages.findUnique({
    where: { id: 1 },
    select: { nomAssociation: true },
  });

  const carnet = await chargerCarnetMesures(
    session.membre.id,
    type,
    reglages?.nomAssociation ?? "APSBEC",
  );

  return (
    <EcranMesures carnet={carnet} aujourdhui={toIsoDate(aujourdhui)} />
  );
}
