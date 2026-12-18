import type { Metadata } from "next";
import { Role } from "@prisma/client";
import { forbidden } from "next/navigation";

import { ListeParticipations } from "@/components/espace/liste-participations";
import { ListeCotisations } from "@/components/exceptionnelles/liste-cotisations";
import { peutGererExceptionnelles } from "@/lib/auth/roles";
import { requireSession } from "@/lib/auth/session";
import { participationsDuMembre } from "@/server/espace-membre";
import { listerCotisations } from "@/server/exceptionnelles";

export const metadata: Metadata = {
  title: "Exceptionnelles",
};

export default async function PageExceptionnelles() {
  const session = await requireSession();
  const roles = session.membre.roles;
  if (!peutGererExceptionnelles(roles)) {
    if (!roles.includes(Role.MEMBRE)) forbidden();
    const participations = await participationsDuMembre(session.membre.id);
    return <ListeParticipations lignes={participations} />;
  }

  const lignes = await listerCotisations();
  return <ListeCotisations lignes={lignes} />;
}
