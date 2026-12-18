"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { inscrire } from "@/app/(public)/inscription/actions";
import { EcranInscription } from "@/components/auth/ecran-inscription";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { MESSAGE_DEMANDE_ENVOYEE } from "@/lib/auth/constantes";
import { MOIS_NAISSANCE } from "@/lib/auth/naissance";
import type { creerSchemaInscription } from "@/lib/auth/schemas";
import { resolverZod } from "@/lib/forms/resolver-differe";
import { cn } from "@/lib/utils";

const liste =
  "h-14 w-full appearance-none rounded-xl border border-input bg-secondary/70 pr-8 pl-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

function chiffres(valeur: string, maximum: number) {
  return valeur.replace(/\D/g, "").slice(0, maximum);
}

function IconeChevron() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="pointer-events-none absolute top-1/2 right-2.5 size-5 -translate-y-1/2 text-muted-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function IconeTelephone() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.81.3 1.6.54 2.36a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.72-1.11a2 2 0 0 1 2.11-.45c.76.24 1.55.41 2.36.54A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function IconeCadenas() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="18" height="11" x="3" y="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function IconeOeil() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconeOeilBarre() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9.9 4.24A10.9 10.9 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M6.1 6.1A18.4 18.4 0 0 0 2 12s3.5 7 10 7a10.8 10.8 0 0 0 5.1-1.3" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="M3 3l18 18" />
    </svg>
  );
}

function MarqueSucces() {
  return (
    <span className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm ring-4 ring-warning">
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="size-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
    </span>
  );
}

function TitreBloc({ children }: { children: string }) {
  return (
    <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
    </h2>
  );
}

export function FormulaireInscription({
  anneeCourante,
  aujourdhui,
}: {
  anneeCourante: number;
  aujourdhui: string;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [envoye, setEnvoye] = useState(false);
  const [pinVisible, setPinVisible] = useState(false);
  const alerte = useRef<HTMLParagraphElement>(null);
  type Valeurs = z.infer<ReturnType<typeof creerSchemaInscription>>;

  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/auth/schemas").then((module) =>
        module.creerSchemaInscription(new Date(aujourdhui)),
      ),
    ),
    defaultValues: {
      nom: "",
      prenom: "",
      telephone: "",
      jour: "",
      mois: "",
      annee: "",
      pin: "",
      confirmation: "",
      consentement: false,
      site: "",
    },
  });

  const annees = useMemo(() => {
    const listeAnnees: string[] = [];
    for (let annee = anneeCourante; annee >= 1920; annee -= 1) {
      listeAnnees.push(String(annee));
    }
    return listeAnnees;
  }, [anneeCourante]);

  async function onSubmit(valeurs: Valeurs) {
    setMessage(null);
    const resultat = await inscrire(valeurs);
    if (!resultat.ok) {
      if (resultat.champs) {
        for (const [champ, texte] of Object.entries(resultat.champs)) {
          form.setError(champ as keyof Valeurs, { message: texte });
        }
      }
      if (resultat.message) {
        setMessage(resultat.message);
      }
      return;
    }
    setEnvoye(true);
  }

  useEffect(() => {
    if (envoye) {
      document.getElementById("titre-inscription")?.focus();
      return;
    }
    if (!message) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    alerte.current?.scrollIntoView({ block: "center" });
  }, [envoye, message]);

  if (envoye) {
    return (
      <EcranInscription
        titre={MESSAGE_DEMANDE_ENVOYEE}
        description="Vous pourrez vous connecter dès que votre demande sera acceptée. Gardez votre code PIN."
        visuel={<MarqueSucces />}
        centre
      >
        <Button asChild size="lg" className="w-full text-base">
          <Link href="/connexion">Aller à la connexion</Link>
        </Button>
      </EcranInscription>
    );
  }

  return (
    <EcranInscription
      titre="Inscription"
      description="Le trésorier valide votre demande avant l'ouverture du compte."
    >
      <Form {...form}>
        <form
          noValidate
          className="relative flex w-full flex-col gap-5"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <div
            aria-hidden="true"
            className="absolute -left-[10000px] h-px w-px overflow-hidden"
          >
            <label htmlFor="site">Site</label>
            <input
              id="site"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              {...form.register("site")}
            />
          </div>

          {message ? (
            <p
              ref={alerte}
              role="alert"
              className="rounded-xl bg-destructive/10 px-3 py-3 text-sm font-medium text-destructive"
            >
              {message}
            </p>
          ) : null}

          <section className="flex flex-col gap-4">
            <TitreBloc>Vos informations</TitreBloc>

            <FormField
              control={form.control}
              name="nom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nom</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      autoComplete="family-name"
                      autoCapitalize="words"
                      className="h-14 bg-secondary/70"
                      onChange={(event) => {
                        setMessage(null);
                        field.onChange(event);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="prenom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Prénom</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      autoComplete="given-name"
                      autoCapitalize="words"
                      className="h-14 bg-secondary/70"
                      onChange={(event) => {
                        setMessage(null);
                        field.onChange(event);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="telephone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Numéro WhatsApp</FormLabel>
                  <div className="relative">
                    <IconeTelephone />
                    <FormControl>
                      <Input
                        {...field}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="+237 6XX XX XX XX"
                        className="h-14 bg-secondary/70 pr-3 pl-11"
                        onChange={(event) => {
                          setMessage(null);
                          field.onChange(event);
                        }}
                      />
                    </FormControl>
                  </div>
                  <FormDescription>
                    Ce numéro sert d&apos;identifiant pour vous connecter.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Date de naissance</legend>
              <div className="grid grid-cols-2 gap-x-2 gap-y-3">
                <FormField
                  control={form.control}
                  name="jour"
                  render={({ field }) => (
                    <FormItem className="min-w-0">
                      <FormLabel>Jour</FormLabel>
                      <div className="relative">
                        <FormControl>
                          <select
                            {...field}
                            autoComplete="bday-day"
                            className={cn(
                              liste,
                              !field.value && "text-muted-foreground",
                            )}
                          >
                            <option value="">Jour</option>
                            {Array.from({ length: 31 }, (_, index) => {
                              const jour = String(index + 1);
                              return (
                                <option key={jour} value={jour}>
                                  {jour}
                                </option>
                              );
                            })}
                          </select>
                        </FormControl>
                        <IconeChevron />
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="mois"
                  render={({ field }) => (
                    <FormItem className="min-w-0">
                      <FormLabel>Mois</FormLabel>
                      <div className="relative">
                        <FormControl>
                          <select
                            {...field}
                            autoComplete="bday-month"
                            className={cn(
                              liste,
                              !field.value && "text-muted-foreground",
                            )}
                          >
                            <option value="">Mois</option>
                            {MOIS_NAISSANCE.map((mois) => (
                              <option key={mois.valeur} value={mois.valeur}>
                                {mois.libelle}
                              </option>
                            ))}
                          </select>
                        </FormControl>
                        <IconeChevron />
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="annee"
                  render={({ field }) => (
                    <FormItem className="col-span-2 min-w-0">
                      <FormLabel>Année</FormLabel>
                      <div className="relative">
                        <FormControl>
                          <select
                            {...field}
                            autoComplete="bday-year"
                            className={cn(
                              liste,
                              !field.value && "text-muted-foreground",
                            )}
                          >
                            <option value="">Année</option>
                            {annees.map((annee) => (
                              <option key={annee} value={annee}>
                                {annee}
                              </option>
                            ))}
                          </select>
                        </FormControl>
                        <IconeChevron />
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </fieldset>
          </section>

          <section className="flex flex-col gap-4 border-t border-border pt-5">
            <TitreBloc>Code d&apos;accès</TitreBloc>

            <FormField
              control={form.control}
              name="pin"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Code PIN</FormLabel>
                  <div className="relative">
                    <IconeCadenas />
                    <FormControl>
                      <Input
                        {...field}
                        type={pinVisible ? "text" : "password"}
                        inputMode="numeric"
                        autoComplete="new-password"
                        pattern="[0-9]*"
                        maxLength={6}
                        className="h-14 bg-secondary/70 pr-14 pl-11 tracking-[0.3em]"
                        onChange={(event) => {
                          setMessage(null);
                          field.onChange(chiffres(event.target.value, 6));
                        }}
                      />
                    </FormControl>
                    <BoutonVisibilite
                      visible={pinVisible}
                      onToggle={() => setPinVisible((visible) => !visible)}
                    />
                  </div>
                  <FormDescription>
                    Choisissez 4 à 6 chiffres. Il vous servira à vous connecter.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirmation du code</FormLabel>
                  <div className="relative">
                    <IconeCadenas />
                    <FormControl>
                      <Input
                        {...field}
                        type={pinVisible ? "text" : "password"}
                        inputMode="numeric"
                        autoComplete="new-password"
                        pattern="[0-9]*"
                        maxLength={6}
                        className="h-14 bg-secondary/70 pr-14 pl-11 tracking-[0.3em]"
                        onChange={(event) => {
                          setMessage(null);
                          field.onChange(chiffres(event.target.value, 6));
                        }}
                      />
                    </FormControl>
                    <BoutonVisibilite
                      visible={pinVisible}
                      onToggle={() => setPinVisible((visible) => !visible)}
                    />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </section>

          <FormField
            control={form.control}
            name="consentement"
            render={({ field }) => (
              <FormItem>
                <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-border bg-secondary/50 px-3 py-3">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(valeur) => {
                        setMessage(null);
                        field.onChange(valeur === true);
                      }}
                      className="size-6 min-h-6 min-w-6"
                    />
                  </FormControl>
                  <span
                    className={cn(
                      "text-sm leading-snug",
                      form.formState.errors.consentement &&
                        "font-medium text-destructive",
                    )}
                  >
                    J&apos;accepte que mes informations servent à la gestion de
                    l&apos;APSBEC
                  </span>
                </label>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex flex-col gap-3">
            <Button
              type="submit"
              size="lg"
              className="w-full text-base"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? "Envoi…" : "Envoyer la demande"}
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full text-base"
            >
              <Link href="/connexion">Déjà inscrit ? Se connecter</Link>
            </Button>
          </div>
        </form>
      </Form>
    </EcranInscription>
  );
}

function BoutonVisibilite({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="absolute top-1/2 right-1 flex size-12 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground"
      aria-label={visible ? "Masquer les codes" : "Afficher les codes"}
      aria-pressed={visible}
      onClick={onToggle}
    >
      {visible ? <IconeOeilBarre /> : <IconeOeil />}
    </button>
  );
}
