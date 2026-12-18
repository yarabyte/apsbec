import type { Metadata } from "next";
import { Role } from "@prisma/client";

import { ListeRecus } from "@/components/espace/liste-recus";
import { requireRole } from "@/lib/auth/session";
import { listerRecus } from "@/server/espace-membre";

export const metadata: Metadata = {
  title: "Mes reçus",
};

export default async function PageMesRecus() {
  const session = await requireRole(Role.MEMBRE);
  const recus = await listerRecus(session.membre.id);
  return <ListeRecus recus={recus} />;
}
