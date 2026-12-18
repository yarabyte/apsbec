"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { annulerVersement } from "@/app/(espace)/membres/actions";
import { EcranTexte } from "@/components/encaissement/ecran-texte";
import { Button } from "@/components/ui/button";
import { EtatVide } from "@/components/ui/etat-vide";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { MOTIF_ANNULATION_MIN } from "@/lib/encaissement/constantes";
import type { schemaAnnulation } from "@/lib/encaissement/schema";
import { resolverZod } from "@/lib/forms/resolver-differe";
import { cn } from "@/lib/utils";

type Valeurs = z.infer<typeof schemaAnnulation>;

type Annonce = {
  texte: string;
  lien: string | null;
};

export function HistoriqueVersements({
  versements,
  peutAnnuler,
}: {
  versements: {
    id: string;
    ligne: string;
    annule: boolean;
    motif: string | null;
  }[];
  peutAnnuler: boolean;
}) {
  const router = useRouter();
  const [annonce, setAnnonce] = useState<Annonce | null>(null);

  return (
    <section
      className="surface flex flex-col gap-3 p-4"
      aria-labelledby="titre-versements"
    >
      <h2 id="titre-versements" className="text-base font-semibold">
        Versements
      </h2>
      {annonce ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Message d&apos;annulation</h3>
          <EcranTexte texte={annonce.texte} lien={annonce.lien} />
        </div>
      ) : null}
      {versements.length === 0 ? (
        <EtatVide>Aucun versement.</EtatVide>
      ) : (
        <ul className="flex flex-col gap-2">
          {versements.map((versement) => (
            <li
              key={versement.id}
              className="rounded-xl border border-border bg-secondary/40 p-3"
            >
              <p className={cn("text-sm", versement.annule && "line-through")}>
                {versement.ligne}
              </p>
              {versement.annule ? (
                <p className="mt-1 text-sm text-destructive">
                  Annulé
                  {versement.motif ? ` : ${versement.motif}` : ""}
                </p>
              ) : peutAnnuler ? (
                <AnnulerLigne
                  versementId={versement.id}
                  resume={versement.ligne}
                  onAnnule={(message) => {
                    setAnnonce(message);
                    router.refresh();
                  }}
                />
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AnnulerLigne({
  versementId,
  resume,
  onAnnule,
}: {
  versementId: string;
  resume: string;
  onAnnule: (annonce: Annonce) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/encaissement/schema").then((module) => module.schemaAnnulation),
    ),
    defaultValues: { versementId, motif: "" },
  });
  const motif = form.watch("motif");
  const tropCourt = motif.trim().length < MOTIF_ANNULATION_MIN;

  function changerOuvert(suivant: boolean) {
    setOuvert(suivant);
    if (suivant) {
      form.reset({ versementId, motif: "" });
      setMessage(null);
      setEnCours(false);
    }
  }

  async function onSubmit(valeurs: Valeurs) {
    if (enCours) return;
    setEnCours(true);
    setMessage(null);
    try {
      const resultat = await annulerVersement(valeurs);
      if (!resultat.ok) {
        if (resultat.champs?.motif) {
          form.setError("motif", { message: resultat.champs.motif });
        }
        setMessage(resultat.message ?? "L'annulation n'a pas abouti.");
        setEnCours(false);
        return;
      }
      setOuvert(false);
      onAnnule({ texte: resultat.texte, lien: resultat.lien });
    } catch {
      setMessage("L'annulation n'a pas abouti. Réessayez.");
      setEnCours(false);
    }
  }

  return (
    <Drawer open={ouvert} onOpenChange={changerOuvert}>
      <Button
        type="button"
        variant="destructive"
        className="mt-3 w-full"
        onClick={() => changerOuvert(true)}
      >
        Annuler
      </Button>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Annuler le versement</DrawerTitle>
          <DrawerDescription>
            {resume}. Le versement reste visible, barré, et la situation est
            recalculée.
          </DrawerDescription>
        </DrawerHeader>
        <form
          className="flex flex-col gap-3 px-4"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor={`motif-${versementId}`}>Motif</Label>
            <textarea
              id={`motif-${versementId}`}
              rows={4}
              maxLength={500}
              className="min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              {...form.register("motif")}
            />
            <p className="text-sm text-muted-foreground">
              {MOTIF_ANNULATION_MIN} caractères au moins.
            </p>
            {form.formState.errors.motif ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.motif.message}
              </p>
            ) : null}
          </div>
          {message ? (
            <p role="alert" className="text-sm text-destructive">
              {message}
            </p>
          ) : null}
          <DrawerFooter className="px-0">
            <Button
              type="submit"
              variant="destructive"
              size="lg"
              className="w-full"
              disabled={enCours || tropCourt}
            >
              {enCours ? "Annulation…" : "Confirmer l'annulation"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
