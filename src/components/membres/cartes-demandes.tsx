"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import {
  refuserInscription,
  validerInscription,
} from "@/app/(espace)/membres/demandes/actions";
import { EtatVide } from "@/components/ui/etat-vide";
import { notifierSucces } from "@/components/ui/notifier";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { MOIS } from "@/lib/membres/mois";
import type { schemaRefus, schemaValidation } from "@/lib/membres/schemas";
import { resolverZod } from "@/lib/forms/resolver-differe";

export type DemandeCarte = {
  id: string;
  nomAffiche: string;
  telephoneAffiche: string;
  lienWhatsApp: string;
  dateAffichee: string;
  mois: string;
  annee: string;
};

const liste =
  "h-12 w-full min-w-0 rounded-xl border border-input bg-card px-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

const zone =
  "min-h-24 w-full rounded-md border border-input bg-transparent px-2.5 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

type ValeursValidation = z.infer<typeof schemaValidation>;
type ValeursRefus = z.infer<typeof schemaRefus>;

export function CartesDemandes({
  demandes,
  annees,
}: {
  demandes: DemandeCarte[];
  annees: string[];
}) {
  if (demandes.length === 0) {
    return (
      <EtatVide>Aucune demande en attente.</EtatVide>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {demandes.map((demande) => (
        <li key={demande.id}>
          <article className="flex flex-col gap-3 rounded-xl bg-card p-4 surface">
            <div>
              <h2 className="text-base font-semibold">{demande.nomAffiche}</h2>
              <a
                href={demande.lienWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center text-primary underline-offset-4 hover:underline"
              >
                {demande.telephoneAffiche}
              </a>
              <p className="text-sm text-muted-foreground">
                Demande du {demande.dateAffichee}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <TiroirValidation demande={demande} annees={annees} />
              <TiroirRefus demande={demande} />
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}

function anneesDe(demande: DemandeCarte, annees: string[]): string[] {
  if (annees.includes(demande.annee)) return annees;
  return [demande.annee, ...annees].sort();
}

function TiroirValidation({
  demande,
  annees,
}: {
  demande: DemandeCarte;
  annees: string[];
}) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const form = useForm<ValeursValidation>({
    resolver: resolverZod(() =>
      import("@/lib/membres/schemas").then((module) => module.schemaValidation),
    ),
    defaultValues: {
      membreId: demande.id,
      ancien: false,
      mois: demande.mois,
      annee: demande.annee,
      sensSolde: "dette",
      solde: "",
    },
  });
  const ancien = form.watch("ancien");

  async function onSubmit(valeurs: ValeursValidation) {
    const resultat = await validerInscription(valeurs);
    if (!resultat.ok) {
      if (resultat.champs) {
        for (const [champ, texte] of Object.entries(resultat.champs)) {
          form.setError(champ as keyof ValeursValidation, { message: texte });
        }
      }
      if (resultat.message) {
        form.setError("root", { message: resultat.message });
      }
      return;
    }
    notifierSucces("Inscription validée.");
    setOuvert(false);
    router.refresh();
  }

  return (
    <Drawer open={ouvert} onOpenChange={setOuvert}>
      <DrawerTrigger asChild>
        <Button type="button" className="w-full">
          Valider
        </Button>
      </DrawerTrigger>
      <DrawerContent className="max-h-[90vh] overflow-y-auto">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <DrawerHeader className="text-left">
              <DrawerTitle>Valider l&apos;inscription</DrawerTitle>
              <DrawerDescription>{demande.nomAffiche}</DrawerDescription>
            </DrawerHeader>
            <div className="flex flex-col gap-4 px-4">
              {ancien ? (
                <p className="text-sm">Mois d&apos;adhésion : janvier 2027</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <FormField
                    control={form.control}
                    name="mois"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mois d&apos;adhésion</FormLabel>
                        <FormControl>
                          <select className={liste} {...field}>
                            {MOIS.map((mois) => (
                              <option key={mois.valeur} value={mois.valeur}>
                                {mois.libelle}
                              </option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="annee"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Année</FormLabel>
                        <FormControl>
                          <select className={liste} {...field}>
                            {anneesDe(demande, annees).map((annee) => (
                              <option key={annee} value={annee}>
                                {annee}
                              </option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              <FormField
                control={form.control}
                name="ancien"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex min-h-12 items-center gap-3">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={(valeur) => {
                            field.onChange(valeur === true);
                          }}
                          className="size-6"
                        />
                      </FormControl>
                      <FormLabel className="text-sm font-normal">
                        Ancien membre (reprise)
                      </FormLabel>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {ancien ? (
                <div className="flex flex-col gap-3">
                  <FormField
                    control={form.control}
                    name="sensSolde"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Solde d&apos;ouverture</FormLabel>
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            type="button"
                            variant={field.value === "dette" ? "default" : "outline"}
                            aria-pressed={field.value === "dette"}
                            onClick={() => field.onChange("dette")}
                          >
                            Dette
                          </Button>
                          <Button
                            type="button"
                            variant={
                              field.value === "avance" ? "default" : "outline"
                            }
                            aria-pressed={field.value === "avance"}
                            onClick={() => field.onChange("avance")}
                          >
                            Avance
                          </Button>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="solde"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Montant</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="0"
                            onChange={(event) => {
                              field.onChange(
                                event.target.value.replace(/\D/g, "").slice(0, 9),
                              );
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <p className="text-sm text-muted-foreground">
                    Une dette augmente le montant dû. Une avance est un crédit.
                  </p>
                </div>
              ) : null}

              {form.formState.errors.root?.message ? (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {form.formState.errors.root.message}
                </p>
              ) : null}
            </div>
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
        </Form>
      </DrawerContent>
    </Drawer>
  );
}

function TiroirRefus({ demande }: { demande: DemandeCarte }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const form = useForm<ValeursRefus>({
    resolver: resolverZod(() =>
      import("@/lib/membres/schemas").then((module) => module.schemaRefus),
    ),
    defaultValues: { membreId: demande.id, motif: "" },
  });

  async function onSubmit(valeurs: ValeursRefus) {
    const resultat = await refuserInscription(valeurs);
    if (!resultat.ok) {
      if (resultat.champs) {
        for (const [champ, texte] of Object.entries(resultat.champs)) {
          form.setError(champ as keyof ValeursRefus, { message: texte });
        }
      }
      if (resultat.message) {
        form.setError("root", { message: resultat.message });
      }
      return;
    }
    notifierSucces("Demande refusée.");
    setOuvert(false);
    router.refresh();
  }

  return (
    <Drawer open={ouvert} onOpenChange={setOuvert}>
      <DrawerTrigger asChild>
        <Button type="button" variant="destructive" className="w-full">
          Refuser
        </Button>
      </DrawerTrigger>
      <DrawerContent className="max-h-[90vh] overflow-y-auto">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <DrawerHeader className="text-left">
              <DrawerTitle>Refuser la demande</DrawerTitle>
              <DrawerDescription>{demande.nomAffiche}</DrawerDescription>
            </DrawerHeader>
            <div className="px-4">
              <FormField
                control={form.control}
                name="motif"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Motif du refus</FormLabel>
                    <FormControl>
                      <textarea {...field} className={zone} maxLength={500} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {form.formState.errors.root?.message ? (
                <p
                  role="alert"
                  className="mt-3 text-sm font-medium text-destructive"
                >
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
                {form.formState.isSubmitting ? "Refus…" : "Refuser"}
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
        </Form>
      </DrawerContent>
    </Drawer>
  );
}
