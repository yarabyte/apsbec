"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import {
  rejeterDepense,
  validerDepense,
} from "@/app/(espace)/depenses/actions";
import { PhotoJustificatif } from "@/components/depenses/photo-justificatif";
import { EtatVide } from "@/components/ui/etat-vide";
import { notifierSucces } from "@/components/ui/notifier";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import type {
  schemaDecisionDepense,
  schemaRejetDepense,
} from "@/lib/depenses/schema";
import { resolverZod } from "@/lib/forms/resolver-differe";

export type DepenseCarte = {
  id: string;
  montant: string;
  categorie: string;
  motif: string;
  date: string;
  auteur: string;
  aMoi: boolean;
  aPhoto: boolean;
};

const zone =
  "min-h-24 w-full rounded-md border border-input bg-transparent px-2.5 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

type ValeursValidation = z.infer<typeof schemaDecisionDepense>;
type ValeursRejet = z.infer<typeof schemaRejetDepense>;

export function CartesAValider({ depenses }: { depenses: DepenseCarte[] }) {
  if (depenses.length === 0) {
    return (
      <EtatVide>Aucune dépense à valider.</EtatVide>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {depenses.map((depense) => (
        <li key={depense.id}>
          <article className="flex flex-col gap-3 rounded-xl bg-card p-4 surface">
            {depense.aPhoto ? (
              <PhotoJustificatif
                id={depense.id}
                libelle={depense.motif}
                taille="large"
              />
            ) : (
              <p className="text-sm text-muted-foreground">Sans photo.</p>
            )}
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold tabular-nums">
                {depense.montant}
              </h2>
              <p className="text-sm font-medium">{depense.categorie}</p>
              <p className="text-sm break-words">{depense.motif}</p>
              <p className="text-sm text-muted-foreground">{depense.date}</p>
              <p className="text-sm text-muted-foreground">
                Saisie par {depense.auteur}
              </p>
            </div>
            {depense.aMoi ? (
              <p className="text-sm text-muted-foreground">
                Vous avez saisi cette dépense. Un autre compte doit la décider.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <TiroirValidation depense={depense} />
                <TiroirRejet depense={depense} />
              </div>
            )}
          </article>
        </li>
      ))}
    </ul>
  );
}

function TiroirValidation({ depense }: { depense: DepenseCarte }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<ValeursValidation>({
    resolver: resolverZod(() =>
      import("@/lib/depenses/schema").then(
        (module) => module.schemaDecisionDepense,
      ),
    ),
    defaultValues: { depenseId: depense.id },
  });

  async function onSubmit(valeurs: ValeursValidation) {
    setMessage(null);
    const resultat = await validerDepense(valeurs);
    if (!resultat.ok) {
      setMessage(resultat.message ?? "La validation n'a pas abouti.");
      return;
    }
    notifierSucces("Dépense validée.");
    setOuvert(false);
    router.refresh();
  }

  return (
    <Drawer
      open={ouvert}
      onOpenChange={(suivant) => {
        setOuvert(suivant);
        if (!suivant) setMessage(null);
      }}
    >
      <DrawerTrigger asChild>
        <Button type="button" className="w-full">
          Valider
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <DrawerHeader className="text-left">
            <DrawerTitle>Valider cette dépense</DrawerTitle>
            <DrawerDescription>
              {depense.montant} · {depense.categorie}. Elle sera retirée du
              solde de caisse.
            </DrawerDescription>
          </DrawerHeader>
          {message ? (
            <p role="alert" className="px-4 text-sm text-destructive">
              {message}
            </p>
          ) : null}
          <DrawerFooter>
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? "Validation…" : "Valider"}
            </Button>
            <DrawerClose asChild>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                disabled={form.formState.isSubmitting}
              >
                Annuler
              </Button>
            </DrawerClose>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}

function TiroirRejet({ depense }: { depense: DepenseCarte }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const form = useForm<ValeursRejet>({
    resolver: resolverZod(() =>
      import("@/lib/depenses/schema").then((module) => module.schemaRejetDepense),
    ),
    defaultValues: { depenseId: depense.id, motif: "" },
  });

  async function onSubmit(valeurs: ValeursRejet) {
    const resultat = await rejeterDepense(valeurs);
    if (!resultat.ok) {
      if (resultat.champs?.motif) {
        form.setError("motif", { message: resultat.champs.motif });
      }
      if (resultat.message) {
        form.setError("root", { message: resultat.message });
      }
      return;
    }
    notifierSucces("Dépense rejetée.");
    setOuvert(false);
    form.reset({ depenseId: depense.id, motif: "" });
    router.refresh();
  }

  return (
    <Drawer
      open={ouvert}
      onOpenChange={(suivant) => {
        setOuvert(suivant);
        if (!suivant) form.reset({ depenseId: depense.id, motif: "" });
      }}
    >
      <DrawerTrigger asChild>
        <Button type="button" variant="destructive" className="w-full">
          Rejeter
        </Button>
      </DrawerTrigger>
      <DrawerContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <DrawerHeader className="text-left">
            <DrawerTitle>Rejeter la dépense</DrawerTitle>
            <DrawerDescription>
              {depense.montant} · {depense.categorie}. Le solde ne changera pas.
            </DrawerDescription>
          </DrawerHeader>
          <div className="flex flex-col gap-2 px-4">
            <Label htmlFor={`motif-${depense.id}`}>Motif du rejet</Label>
            <textarea
              id={`motif-${depense.id}`}
              rows={3}
              maxLength={500}
              className={zone}
              aria-invalid={form.formState.errors.motif ? true : undefined}
              {...form.register("motif")}
            />
            {form.formState.errors.motif ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.motif.message}
              </p>
            ) : null}
            {form.formState.errors.root?.message ? (
              <p role="alert" className="text-sm text-destructive">
                {form.formState.errors.root.message}
              </p>
            ) : null}
          </div>
          <DrawerFooter>
            <Button
              type="submit"
              size="lg"
              variant="destructive"
              className="w-full"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? "Rejet…" : "Rejeter"}
            </Button>
            <DrawerClose asChild>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                disabled={form.formState.isSubmitting}
              >
                Annuler
              </Button>
            </DrawerClose>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
