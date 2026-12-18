"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { encaisser, previsualiser } from "@/app/(espace)/encaisser/actions";
import { PaveMontant } from "@/components/encaissement/pave-montant";
import { Pastille } from "@/components/membres/pastille";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BulleMessageWhatsApp } from "@/components/whatsapp/bulle-message";
import { addDays, parseIsoDate, toIsoDate } from "@/lib/dates-civiles";
import {
  CIBLE_COTISATION,
  DELAI_ENCAISSEMENT_JOURS,
} from "@/lib/encaissement/constantes";
import type { creerSchemaEncaissement } from "@/lib/encaissement/schema";
import { resolverZod } from "@/lib/forms/resolver-differe";
import {
  depasseReste,
  messageDepassement,
  resteDu,
  type CibleOuverte,
} from "@/lib/exceptionnelles/calcul";
import type { Pastille as PastilleEtat } from "@/lib/ledger/types";
import {
  correspondRecherche,
  nomAffiche,
  type StatutListe,
} from "@/lib/membres/liste";
import { libelleStatutMembre } from "@/lib/membres/textes";
import { formatFCFA } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";

export type MembreEncaissement = {
  id: string;
  nom: string;
  prenom: string;
  telephone: string;
  statut: StatutListe;
  pastille: PastilleEtat;
  montantDu: string;
};

type Valeurs = z.infer<ReturnType<typeof creerSchemaEncaissement>>;

function telephoneAffiche(valeur: string): string {
  try {
    return formatPhone(valeur);
  } catch {
    return valeur;
  }
}

export function FormulaireEncaissement({
  aujourdhui,
  jeton,
  membres,
  cibles,
  pourInitial,
  pourInvalide,
  membreInitial,
  membreInconnu,
  membreHorsCible,
}: {
  aujourdhui: string;
  jeton: string;
  membres: MembreEncaissement[];
  cibles: CibleOuverte[];
  pourInitial: string;
  pourInvalide: boolean;
  membreInitial: MembreEncaissement | null;
  membreInconnu: boolean;
  membreHorsCible: boolean;
}) {
  const router = useRouter();
  const jour = useMemo(() => parseIsoDate(aujourdhui), [aujourdhui]);
  const borneMin = jour
    ? toIsoDate(addDays(jour, -DELAI_ENCAISSEMENT_JOURS))
    : aujourdhui;
  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/encaissement/schema").then((module) =>
        module.creerSchemaEncaissement(
          jour ?? new Date(Date.UTC(2000, 0, 1)),
        ),
      ),
    ),
    defaultValues: {
      membreId: membreInitial?.id ?? "",
      pour: pourInitial,
      montant: 0,
      mode: "ESPECES",
      reference: "",
      date: aujourdhui,
      jeton,
    },
    mode: "onSubmit",
  });

  const [choisi, setChoisi] = useState<MembreEncaissement | null>(membreInitial);
  const [recherche, setRecherche] = useState("");
  const [chiffres, setChiffres] = useState("");
  const [apercu, setApercu] = useState<string | null>(null);
  const [apercuErreur, setApercuErreur] = useState<string | null>(null);
  const [apercuEnCours, setApercuEnCours] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const verrou = useRef(false);
  const requete = useRef(0);

  const mode = form.watch("mode");
  const pour = form.watch("pour");
  const reference = form.watch("reference") ?? "";
  const date = form.watch("date");
  const montant = chiffres === "" ? 0 : Number(chiffres);
  const cible = cibles.find((item) => item.id === pour) ?? null;
  const verseDeja =
    cible && choisi
      ? (cible.verses.find((item) => item.membreId === choisi.id)?.montant ?? 0)
      : 0;
  const reste = cible ? resteDu(cible.montant, verseDeja) : null;
  const depasse =
    cible !== null && choisi !== null && depasseReste(cible.montant, verseDeja, montant);

  const pool = useMemo(() => {
    if (pour === CIBLE_COTISATION) return membres;
    const courante = cibles.find((item) => item.id === pour);
    if (!courante) return [];
    const ids = new Set(courante.membreIds);
    return membres.filter((membre) => ids.has(membre.id));
  }, [pour, membres, cibles]);

  const resultats = useMemo(() => {
    if (choisi) return [];
    if (pour === CIBLE_COTISATION && recherche.trim().length < 2) return [];
    const limite = pour === CIBLE_COTISATION ? 20 : 30;
    return pool
      .filter((membre) => correspondRecherche(membre, recherche))
      .slice(0, limite);
  }, [choisi, pour, pool, recherche]);

  useEffect(() => {
    const saisie = parseIsoDate(date);
    const horsBorne =
      saisie !== null &&
      jour !== null &&
      (saisie.getTime() > jour.getTime() ||
        saisie.getTime() <
          addDays(jour, -DELAI_ENCAISSEMENT_JOURS).getTime());

    if (!choisi || montant <= 0 || saisie === null || horsBorne) {
      requete.current += 1;
      setApercu(null);
      setApercuErreur(null);
      setApercuEnCours(false);
      return;
    }

    const id = requete.current + 1;
    requete.current = id;
    setApercuEnCours(true);
    const timer = setTimeout(() => {
      void previsualiser({
        membreId: choisi.id,
        montant,
        date,
        pour,
      }).then(
        (resultat) => {
          if (requete.current !== id) return;
          setApercuEnCours(false);
          if (resultat.ok) {
            setApercu(resultat.texte);
            setApercuErreur(null);
          } else {
            setApercu(null);
            setApercuErreur(resultat.message);
          }
        },
        () => {
          if (requete.current !== id) return;
          setApercuEnCours(false);
          setApercu(null);
          setApercuErreur("L'aperçu n'a pas pu être calculé.");
        },
      );
    }, 300);

    return () => clearTimeout(timer);
  }, [choisi, montant, date, jour, pour]);

  function choisir(membre: MembreEncaissement) {
    setChoisi(membre);
    setRecherche("");
    form.setValue("membreId", membre.id);
    setMessage(null);
  }

  function changerMembre() {
    setChoisi(null);
    form.setValue("membreId", "");
    setApercu(null);
  }

  function changerPour(valeur: string) {
    form.setValue("pour", valeur);
    setMessage(null);
    if (valeur === CIBLE_COTISATION || !choisi) return;
    const suivante = cibles.find((item) => item.id === valeur);
    if (!suivante?.membreIds.includes(choisi.id)) {
      changerMembre();
    }
  }

  function changerChiffres(suivant: string) {
    setChiffres(suivant);
    form.setValue("montant", suivant === "" ? 0 : Number(suivant));
  }

  const referenceManquante =
    mode === "MOBILE_MONEY" && reference.trim().length === 0;
  const dateSaisie = parseIsoDate(date);
  const dateFuture =
    dateSaisie !== null && jour !== null && dateSaisie.getTime() > jour.getTime();
  const dateTropAncienne =
    dateSaisie !== null &&
    jour !== null &&
    dateSaisie.getTime() < addDays(jour, -DELAI_ENCAISSEMENT_JOURS).getTime();
  const blocage = !choisi
    ? "Choisissez un membre."
    : cible && !cible.membreIds.includes(choisi.id)
      ? "Ce membre ne participe pas à cette cotisation."
      : montant <= 0
        ? "Indiquez un montant."
        : depasse && reste !== null
          ? messageDepassement(reste)
          : referenceManquante
            ? "Indiquez la référence Mobile Money."
            : dateSaisie === null
              ? "Indiquez une date valide."
              : dateFuture
                ? "La date ne peut pas être dans le futur."
                : dateTropAncienne
                  ? "La date ne peut pas remonter à plus de 60 jours."
                  : null;

  async function onSubmit(valeurs: Valeurs) {
    if (verrou.current) return;
    verrou.current = true;
    setEnCours(true);
    setMessage(null);
    try {
      const resultat = await encaisser(valeurs);
      if (!resultat.ok) {
        if (resultat.champs) {
          for (const [champ, texte] of Object.entries(resultat.champs)) {
            form.setError(champ as keyof Valeurs, { message: texte });
          }
        }
        setMessage(resultat.message ?? "L'encaissement n'a pas abouti.");
        verrou.current = false;
        setEnCours(false);
        return;
      }
      router.push(`/encaisser/recu/${resultat.versementId}`);
      router.refresh();
    } catch {
      setMessage("L'encaissement n'a pas abouti. Réessayez.");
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
      <input type="hidden" {...form.register("jeton")} />
      <input type="hidden" {...form.register("membreId")} />

      <div className="flex flex-col gap-2">
        <Label htmlFor="pour">Pour</Label>
        <select
          id="pour"
          value={pour}
          onChange={(event) => changerPour(event.target.value)}
          className="h-12 w-full rounded-md border border-input bg-background px-2.5 text-base touch-manipulation focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <option value={CIBLE_COTISATION}>Cotisation</option>
          {cibles.map((item) => (
            <option key={item.id} value={item.id}>
              {item.titre}
            </option>
          ))}
        </select>
      </div>

      {pourInvalide ? (
        <p role="alert" className="text-sm text-destructive">
          Cette cotisation ne peut plus être encaissée.
        </p>
      ) : null}

      {membreInconnu ? (
        <p role="alert" className="text-sm text-destructive">
          Ce membre ne peut pas être encaissé.
        </p>
      ) : null}
      {membreHorsCible ? (
        <p role="alert" className="text-sm text-destructive">
          Ce membre ne participe pas à cette cotisation.
        </p>
      ) : null}

      {choisi ? (
        <div className="flex flex-col gap-3 rounded-xl bg-card p-4 surface">
          <div className="flex items-start gap-3">
            <Pastille pastille={choisi.pastille} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {nomAffiche(choisi.nom, choisi.prenom)}
              </p>
              <p className="text-sm text-muted-foreground">
                {telephoneAffiche(choisi.telephone)}
              </p>
              <p className="text-sm">
                {libelleStatutMembre(choisi.statut)} · Dû {choisi.montantDu}
              </p>
            </div>
          </div>
          <Button type="button" variant="outline" onClick={changerMembre}>
            Changer de membre
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <Label htmlFor="recherche-membre">Membre</Label>
          <Input
            id="recherche-membre"
            type="search"
            autoComplete="off"
            placeholder="Nom, prénom ou numéro"
            aria-label="Rechercher un membre"
            value={recherche}
            onChange={(event) => setRecherche(event.target.value)}
          />
          {pour === CIBLE_COTISATION && recherche.trim().length < 2 ? (
            <p className="text-sm text-muted-foreground">
              Saisissez au moins 2 lettres.
            </p>
          ) : resultats.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucun membre ne correspond.
            </p>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl bg-card surface">
              {resultats.map((membre) => (
                <li key={membre.id}>
                  <button
                    type="button"
                    onClick={() => choisir(membre)}
                    className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  >
                    <Pastille pastille={membre.pastille} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {nomAffiche(membre.nom, membre.prenom)}
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {telephoneAffiche(membre.telephone)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm tabular-nums">
                      {membre.montantDu}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {form.formState.errors.membreId ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.membreId.message}
            </p>
          ) : null}
        </div>
      )}

      <PaveMontant
        id="montant"
        valeur={chiffres}
        onChange={changerChiffres}
        erreur={form.formState.errors.montant?.message}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Mode</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["ESPECES", "Espèces"],
              ["MOBILE_MONEY", "Mobile Money"],
            ] as const
          ).map(([valeur, libelle]) => {
            const actif = mode === valeur;
            return (
              <button
                key={valeur}
                type="button"
                aria-pressed={actif}
                onClick={() =>
                  form.setValue("mode", valeur, { shouldValidate: false })
                }
                className={cn(
                  "inline-flex h-12 items-center justify-center rounded-md px-2 text-sm font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  actif
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground",
                )}
              >
                {libelle}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div
        className={cn(
          "flex flex-col gap-2",
          mode !== "MOBILE_MONEY" && "hidden",
        )}
      >
        <Label htmlFor="reference">Référence Mobile Money</Label>
        <Input
          id="reference"
          autoComplete="off"
          maxLength={80}
          aria-invalid={form.formState.errors.reference ? true : undefined}
          {...form.register("reference")}
        />
        {form.formState.errors.reference ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.reference.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="date-versement">Date du versement</Label>
        <Input
          id="date-versement"
          type="date"
          min={borneMin}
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
            Aujourd&apos;hui par défaut. Pas dans le futur, ni au-delà de 60
            jours.
          </p>
        )}
      </div>

      <section aria-live="polite" aria-busy={apercuEnCours} className="flex flex-col gap-2">
        <h2 className="text-base font-semibold">
          {pour === CIBLE_COTISATION
            ? "Aperçu de la répartition"
            : "Aperçu du versement"}
        </h2>
        {apercuEnCours ? (
          <p className="text-sm text-muted-foreground">Calcul…</p>
        ) : null}
        {apercuErreur ? (
          <p className="text-sm text-destructive">{apercuErreur}</p>
        ) : null}
        {apercu ? (
          <BulleMessageWhatsApp
            texte={apercu}
            ariaLabel="Aperçu du message"
            maxHauteur="max-h-72"
          />
        ) : !apercuEnCours && !apercuErreur ? (
          <p className="text-sm text-muted-foreground">
            L&apos;aperçu s&apos;affiche dès qu&apos;un montant est saisi.
          </p>
        ) : null}
      </section>

      <div className="barre-action">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
          {message ? (
            <p role="alert" className="text-sm text-destructive">
              {message}
            </p>
          ) : blocage ? (
            <p className="text-sm text-muted-foreground">{blocage}</p>
          ) : null}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={enCours || blocage !== null}
          >
            {enCours
              ? "Enregistrement…"
              : montant > 0
                ? `Encaisser ${formatFCFA(montant)}`
                : "Encaisser"}
          </Button>
        </div>
      </div>
    </form>
  );
}
