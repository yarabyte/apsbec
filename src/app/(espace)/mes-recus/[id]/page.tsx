import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Role } from "@prisma/client";

import { EcranTexte } from "@/components/encaissement/ecran-texte";
import { requireRole } from "@/lib/auth/session";
import { lireRecu } from "@/server/espace-membre";

export const metadata: Metadata = {
  title: "Reçu",
};

export default async function PageRecuMembre({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireRole(Role.MEMBRE);
  const { id } = await params;
  const recu = await lireRecu(session.membre.id, id);
  if (!recu) notFound();

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/mes-recus"
        className="inline-flex min-h-12 items-center text-sm font-medium text-primary"
      >
        Tous mes reçus
      </Link>
      {recu.annule ? (
        <p className="text-sm text-destructive">
          Ce versement a été annulé.
          {recu.motif ? ` Motif : ${recu.motif}` : ""}
        </p>
      ) : null}
      <EcranTexte texte={recu.texte} lien={null} />
    </div>
  );
}
