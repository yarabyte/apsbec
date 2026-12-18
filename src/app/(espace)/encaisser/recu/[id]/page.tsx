import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Role } from "@prisma/client";

import { EcranTexte } from "@/components/encaissement/ecran-texte";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { nomAffiche } from "@/lib/membres/liste";
import { lienWhatsApp } from "@/lib/whatsapp/recu";

export const metadata: Metadata = {
  title: "Reçu",
};

export default async function PageRecu({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(Role.TRESORIER);
  const { id } = await params;
  const versement = await prisma.versement.findUnique({
    where: { id },
    select: {
      texteRecu: true,
      annule: true,
      membre: {
        select: { id: true, nom: true, prenom: true, telephone: true },
      },
      exceptionnelle: { select: { id: true, titre: true } },
    },
  });

  if (!versement) notFound();

  let lien: string | null = null;
  try {
    lien = lienWhatsApp(versement.membre.telephone, versement.texteRecu);
  } catch {
    lien = null;
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      <header className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">Reçu enregistré</h2>
        <p className="text-sm text-muted-foreground">
          {nomAffiche(versement.membre.nom, versement.membre.prenom)}
        </p>
      </header>
      {versement.annule ? (
        <p className="text-sm text-destructive">Ce versement a été annulé.</p>
      ) : null}
      <EcranTexte texte={versement.texteRecu} lien={lien}>
        {versement.exceptionnelle ? (
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link href={`/exceptionnelles/${versement.exceptionnelle.id}`}>
              Voir la cotisation
            </Link>
          </Button>
        ) : null}
        <Button asChild variant="outline" size="lg" className="w-full">
          <Link href={`/membres/${versement.membre.id}`}>Voir la fiche</Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="w-full">
          <Link href="/encaisser">Nouvel encaissement</Link>
        </Button>
      </EcranTexte>
    </div>
  );
}
