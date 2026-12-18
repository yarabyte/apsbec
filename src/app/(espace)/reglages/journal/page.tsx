import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { EcranJournal } from "@/components/reglages/ecran-journal";
import { requireRole } from "@/lib/auth/session";
import { chargerJournal } from "@/server/journal";

export const metadata: Metadata = {
  title: "Journal",
};

function texte(valeur: string | string[] | undefined): string {
  return typeof valeur === "string" ? valeur : "";
}

export default async function PageJournal({
  searchParams,
}: {
  searchParams: Promise<{ action?: string | string[]; q?: string | string[]; page?: string | string[] }>;
}) {
  await requireRole(Role.ADMIN, Role.PRESIDENT);
  const params = await searchParams;
  const vue = await chargerJournal({
    action: texte(params.action),
    q: texte(params.q),
    page: texte(params.page),
  });

  return <EcranJournal vue={vue} />;
}
