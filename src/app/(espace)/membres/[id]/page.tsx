import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Role, StatutMembre, VersementType } from "@prisma/client";

import { FicheMembre } from "@/components/membres/fiche-membre";
import { ROLES_VOIR_MEMBRES } from "@/lib/auth/roles";
import { requireRole } from "@/lib/auth/session";
import { monthKey, todayDouala } from "@/lib/dates";
import { etat } from "@/lib/ledger";
import { prisma } from "@/lib/db";
import { nomAffiche, type StatutListe } from "@/lib/membres/liste";
import { construireContexteFiche } from "@/lib/membres/statuts";
import {
  inscriptionDue,
  libelleSituation,
  libelleVersement,
  valeurInscription,
} from "@/lib/membres/textes";
import { formatFCFA } from "@/lib/money";
import { formatPhone, lienAppel, lienWhatsApp } from "@/lib/phone";
import { chargerEntreeLedger } from "@/server/ledger-service";

export const metadata: Metadata = {
  title: "Fiche membre",
};

const STATUTS_FICHE: StatutMembre[] = [
  StatutMembre.ACTIF,
  StatutMembre.SUSPENDU,
  StatutMembre.DEMISSIONNAIRE,
];

export default async function PageFicheMembre({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireRole(...ROLES_VOIR_MEMBRES);
  const { id } = await params;
  const membre = await prisma.membre.findUnique({
    where: { id },
    select: {
      id: true,
      nom: true,
      prenom: true,
      telephone: true,
      dateNaissance: true,
      statut: true,
      moisAdhesion: true,
      soldeOuverture: true,
      suspensions: {
        select: { id: true, moisDebut: true, moisFin: true },
      },
      _count: {
        select: {
          versements: { where: { type: VersementType.COTISATION } },
        },
      },
      versements: {
        where: { type: VersementType.COTISATION },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          numeroRecu: true,
          montant: true,
          mode: true,
          reference: true,
          date: true,
          annule: true,
          motifAnnulation: true,
        },
      },
    },
  });

  if (
    !membre ||
    !membre.moisAdhesion ||
    !STATUTS_FICHE.includes(membre.statut)
  ) {
    notFound();
  }

  const dateRef = todayDouala();
  const situation = etat({
    ...(await chargerEntreeLedger(id)),
    dateRef,
  });
  const annee = Number(monthKey(dateRef).slice(0, 4));
  const roles = session.membre.roles;
  const peutGerer =
    roles.includes(Role.ADMIN) || roles.includes(Role.TRESORIER);

  return (
    <FicheMembre
      id={membre.id}
      nomAffiche={nomAffiche(membre.nom, membre.prenom)}
      telephoneAffiche={formatPhone(membre.telephone)}
      lienAppel={lienAppel(membre.telephone)}
      lienWhatsApp={lienWhatsApp(membre.telephone)}
      statut={membre.statut as StatutListe}
      pastille={situation.pastille}
      montantDu={formatFCFA(situation.montantDu)}
      situation={libelleSituation(situation)}
      annee={annee}
      inscription={valeurInscription(
        inscriptionDue(situation.grille),
        situation.inscriptionAnneePayee,
      )}
      grille={situation.grille}
      versements={membre.versements.map((versement) => ({
        id: versement.id,
        ligne: `n° ${versement.numeroRecu} · ${libelleVersement(versement)}`,
        annule: versement.annule,
        motif: versement.motifAnnulation,
      }))}
      peutEncaisser={roles.includes(Role.TRESORIER)}
      contexte={
        peutGerer
          ? construireContexteFiche({
              id: membre.id,
              nom: membre.nom,
              prenom: membre.prenom,
              telephone: membre.telephone,
              dateNaissance: membre.dateNaissance,
              statut: membre.statut as StatutListe,
              moisAdhesion: membre.moisAdhesion,
              soldeOuverture: membre.soldeOuverture,
              nombreVersements: membre._count.versements,
              suspensions: membre.suspensions,
              estAdmin: roles.includes(Role.ADMIN),
              aujourdhui: dateRef,
            })
          : null
      }
    />
  );
}
