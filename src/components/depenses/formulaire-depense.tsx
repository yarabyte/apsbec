"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { creerDepense } from "@/app/(espace)/caisse/actions";
import { PaveMontant } from "@/components/encaissement/pave-montant";
import { notifierSucces } from "@/components/ui/notifier";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseIsoDate } from "@/lib/dates-civiles";
import { compresserJustificatif } from "@/lib/depenses/compresser";
import type { creerSchemaDepense } from "@/lib/depenses/schema";
import { resolverZod } from "@/lib/forms/resolver-differe";
import { formatFCFA } from "@/lib/money";

export type CategorieDepenseOption = {
  id: string;
  nom: string;
};

type Valeurs = z.infer<ReturnType<typeof creerSchemaDepense>>;

const champ =
  "h-12 w-full min-w-0 rounded-xl border border-input bg-card px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

const zone =
  "min-h-24 w-full rounded-md border border-input bg-transparent px-2.5 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function FormulaireDepense({
  aujourdhui,
  categories,
}: {
  aujourdhui: string;
  categories: CategorieDepenseOption[];
}) {
  const router = useRouter();
  const jour = useMemo(
    () => parseIsoDate(aujourdhui) ?? new Date(Date.UTC(2000, 0, 1)),
    [aujourdhui],
  );
  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/depenses/schema").then((module) =>
        module.creerSchemaDepense(jour),
      ),
    ),
    defaultValues: {
      montant: 0,
      categorieId: categories[0]?.id ?? "",
      motif: "",
      date: aujourdhui,
    },
  });

  const [chiffres, setChiffres] = useState("");
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [apercu, setApercu] = useState<string | null>(null);
  const [erreurPhoto, setErreurPhoto] = useState<string | null>(null);
  const [compression, setCompression] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const verrou = useRef(false);
  const fichierRef = useRef<HTMLInputElement>(null);

  const montant = chiffres === "" ? 0 : Number(chiffres);
  const categorieId = form.watch("categorieId");
  const motif = form.watch("motif");
  const date = form.watch("date");

  useEffect(() => {
    if (!photo) {
      setApercu(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setApercu(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function changerChiffres(suivant: string) {
    setChiffres(suivant);
    form.setValue("montant", suivant === "" ? 0 : Number(suivant), {
      shouldValidate: false,
    });
  }

  async function changerPhoto(fichier: File | undefined) {
    setErreurPhoto(null);
    setPhoto(null);
    setMessage(null);
    if (!fichier) return;
    setCompression(true);
    try {
      setPhoto(await compresserJustificatif(fichier));
    } catch (error) {
      setErreurPhoto(
        error instanceof Error
          ? error.message
          : "Cette photo n'a pas pu être lue. Reprenez-la.",
      );
      if (fichierRef.current) fichierRef.current.value = "";
    } finally {
      setCompression(false);
    }
  }

  const dateSaisie = parseIsoDate(date);
  const blocage =
    montant <= 0
      ? "Indiquez un montant."
      : !categorieId
        ? "Choisissez une catégorie."
        : motif.trim().length === 0
          ? "Indiquez le motif."
          : dateSaisie === null
            ? "Indiquez une date valide."
            : dateSaisie.getTime() > jour.getTime()
              ? "La date ne peut pas être dans le futur."
              : compression
                ? "Préparation de la photo…"
                : !photo
                  ? "Ajoutez la photo du justificatif."
                  : null;

  async function onSubmit(valeurs: Valeurs) {
    if (verrou.current || !photo) return;
    verrou.current = true;
    setEnCours(true);
    setMessage(null);
    try {
      const corps = new FormData();
      corps.set("montant", String(valeurs.montant));
      corps.set("categorieId", valeurs.categorieId);
      corps.set("motif", valeurs.motif);
      corps.set("date", valeurs.date);
      corps.set(
        "justificatif",
        new File([photo], "justificatif.jpg", { type: "image/jpeg" }),
      );
      const resultat = await creerDepense(corps);
      if (!resultat.ok) {
        if (resultat.champs) {
          for (const [champ, texte] of Object.entries(resultat.champs)) {
            if (champ === "justificatif") {
              setErreurPhoto(texte);
            } else {
              form.setError(champ as keyof Valeurs, { message: texte });
            }
          }
        }
        if (resultat.message) setMessage(resultat.message);
        else if (!resultat.champs) {
          setMessage("La dépense n'a pas pu être enregistrée.");
        }
        verrou.current = false;
        setEnCours(false);
        return;
      }
      notifierSucces("Dépense envoyée pour validation.");
      router.push("/caisse");
      router.refresh();
    } catch {
      setMessage("La dépense n'a pas pu être enregistrée. Réessayez.");
      verrou.current = false;
      setEnCours(false);
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-6 pb-36"
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <PaveMontant
        id="montant-depense"
        valeur={chiffres}
        onChange={changerChiffres}
        erreur={form.formState.errors.montant?.message}
      />

      <div className="flex flex-col gap-2">
        <Label htmlFor="categorie-depense">Catégorie</Label>
        <select
          id="categorie-depense"
          className={champ}
          aria-invalid={form.formState.errors.categorieId ? true : undefined}
          {...form.register("categorieId")}
        >
          {categories.map((categorie) => (
            <option key={categorie.id} value={categorie.id}>
              {categorie.nom}
            </option>
          ))}
        </select>
        {form.formState.errors.categorieId ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.categorieId.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="motif-depense">Motif</Label>
        <textarea
          id="motif-depense"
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
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="date-depense">Date</Label>
        <Input
          id="date-depense"
          type="date"
          max={aujourdhui}
          aria-invalid={form.formState.errors.date ? true : undefined}
          {...form.register("date")}
        />
        {form.formState.errors.date ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.date.message}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Aujourd&apos;hui par défaut. Pas dans le futur.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="justificatif">Photo du justificatif</Label>
        <Input
          ref={fichierRef}
          id="justificatif"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(event) => {
            void changerPhoto(event.target.files?.[0]);
          }}
        />
        {compression ? (
          <p className="text-sm text-muted-foreground">Préparation de la photo…</p>
        ) : null}
        {erreurPhoto ? (
          <p className="text-sm text-destructive">{erreurPhoto}</p>
        ) : null}
        {apercu && photo ? (
          <figure className="flex flex-col gap-2">
            {/* Aperçu local, avant envoi. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={apercu}
              alt="Aperçu du justificatif"
              className="h-40 w-full rounded-lg object-cover surface"
            />
            <figcaption className="text-sm text-muted-foreground">
              Photo prête · {Math.max(1, Math.round(photo.size / 1024))} Ko
            </figcaption>
          </figure>
        ) : null}
      </div>

      <div className="barre-action">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
          {message ? (
            <p role="alert" className="text-sm text-destructive">
              {message}
            </p>
          ) : blocage ? (
            <p className="text-sm text-muted-foreground">{blocage}</p>
          ) : (
            <p className="text-sm text-muted-foreground">
              La dépense restera à valider par le président.
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={enCours || blocage !== null}
          >
            {enCours
              ? "Enregistrement…"
              : montant > 0
                ? `Enregistrer ${formatFCFA(montant)}`
                : "Enregistrer"}
          </Button>
        </div>
      </div>
    </form>
  );
}
