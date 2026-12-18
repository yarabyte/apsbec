"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  useForm,
  type Control,
  type FieldPath,
  type FieldValues,
  type UseFormReturn,
} from "react-hook-form";

import {
  apercuDemission,
  demissionner,
  enregistrerSolde,
  modifierIdentite,
  reactiver,
  reinitialiserPin,
  suspendre,
  type ResultatFiche,
} from "@/app/(espace)/membres/[id]/actions";
import { EcranTexte } from "@/components/encaissement/ecran-texte";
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
import { ANNEES_NAISSANCE_MIN } from "@/lib/auth/naissance";
import { resolverZod } from "@/lib/forms/resolver-differe";
import { MOIS } from "@/lib/membres/mois";
import { libelleSaisieSolde } from "@/lib/membres/saisie-solde";
import type { ContexteFiche } from "@/lib/membres/statuts";
import type {
  SaisieDemission,
  SaisieIdentite,
  SaisieSolde,
  SaisieSuspension,
} from "@/lib/membres/statuts-schema";

const liste =
  "h-12 w-full min-w-0 rounded-md border border-input bg-background px-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

const zone =
  "min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export type ActionFiche =
  | "suspendre"
  | "reactiver"
  | "demission"
  | "solde"
  | "pin"
  | "identite";

function Alerte({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm font-medium text-destructive">
      {message}
    </p>
  );
}

function appliquerEchec<T extends FieldValues>(
  form: UseFormReturn<T>,
  resultat: { message?: string; champs?: Record<string, string> },
) {
  if (resultat.champs) {
    for (const [champ, texte] of Object.entries(resultat.champs)) {
      form.setError(champ as FieldPath<T>, { message: texte });
    }
  }
  if (resultat.message && !resultat.champs) {
    form.setError("root", { message: resultat.message });
  }
}

function useALouverture(ouvert: boolean, reinitialiser: () => void) {
  const dejaOuvert = useRef(false);
  useEffect(() => {
    if (ouvert && !dejaOuvert.current) reinitialiser();
    dejaOuvert.current = ouvert;
  }, [ouvert, reinitialiser]);
}

function Coquille({
  ouvert,
  onOuvertChange,
  titre,
  description,
  children,
}: {
  ouvert: boolean;
  onOuvertChange: (ouvert: boolean) => void;
  titre: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Drawer open={ouvert} onOpenChange={onOuvertChange} repositionInputs>
      <DrawerContent className="flex max-h-[90dvh] flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]">
        <DrawerHeader className="shrink-0 text-left">
          <DrawerTitle>{titre}</DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
        </DrawerHeader>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain">
          {children}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function Pied({
  enCours,
  libelle,
  variant = "default",
}: {
  enCours: boolean;
  libelle: string;
  variant?: "default" | "destructive";
}) {
  return (
    <DrawerFooter className="sticky bottom-0 z-10 mt-auto border-t border-border bg-popover/95 backdrop-blur supports-backdrop-filter:bg-popover/80">
      <Button
        type="submit"
        size="lg"
        variant={variant}
        className="w-full"
        disabled={enCours}
      >
        {enCours ? "Enregistrement…" : libelle}
      </Button>
      <DrawerClose asChild>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          disabled={enCours}
        >
          Annuler
        </Button>
      </DrawerClose>
    </DrawerFooter>
  );
}

function MoisEtAnnee<T extends FieldValues>({
  control,
  mois,
  annee,
  annees,
  libelleMois,
}: {
  control: Control<T>;
  mois: FieldPath<T>;
  annee: FieldPath<T>;
  annees: string[];
  libelleMois: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <FormField
        control={control}
        name={mois}
        render={({ field }) => (
          <FormItem>
            <FormLabel>{libelleMois}</FormLabel>
            <FormControl>
              <select className={liste} {...field}>
                {MOIS.map((item) => (
                  <option key={item.valeur} value={item.valeur}>
                    {item.libelle}
                  </option>
                ))}
              </select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={annee}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Année</FormLabel>
            <FormControl>
              <select className={liste} {...field}>
                {annees.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}

function TiroirSuspension({
  contexte,
  ouvert,
  onFermer,
}: {
  contexte: ContexteFiche;
  ouvert: boolean;
  onFermer: () => void;
}) {
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const defaut = useMemo(
    () => ({
      membreId: contexte.id,
      moisDebut: contexte.moisDefaut.mois,
      anneeDebut: contexte.moisDefaut.annee,
      sansFin: true,
      moisFin: contexte.moisDefaut.mois,
      anneeFin: contexte.moisDefaut.annee,
      motif: "",
    }),
    [contexte],
  );
  const form = useForm<SaisieSuspension>({
    resolver: resolverZod(() =>
      import("@/lib/membres/statuts-schema").then(
        (module) => module.schemaSuspension,
      ),
    ),
    defaultValues: defaut,
  });
  const sansFin = form.watch("sansFin");

  useALouverture(ouvert, () => {
    form.reset(defaut);
    setEnCours(false);
  });

  function changer(suivant: boolean) {
    if (!suivant && enCours) return;
    if (!suivant) onFermer();
  }

  async function onSubmit(valeurs: SaisieSuspension) {
    if (enCours) return;
    setEnCours(true);
    form.clearErrors("root");
    try {
      const resultat = await suspendre(valeurs);
      if (!resultat.ok) {
        appliquerEchec(form, resultat);
        return;
      }
      notifierSucces("Membre suspendu.");
      onFermer();
      router.refresh();
    } catch {
      form.setError("root", {
        message: "La suspension n'a pas abouti. Réessayez.",
      });
    } finally {
      setEnCours(false);
    }
  }

  return (
    <Coquille
      ouvert={ouvert}
      onOuvertChange={changer}
      titre="Suspendre"
      description={contexte.nomAffiche}
    >
      {contexte.peutChangerStatut ? (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="flex flex-col gap-4 px-4">
              <MoisEtAnnee
                control={form.control}
                mois="moisDebut"
                annee="anneeDebut"
                annees={contexte.annees}
                libelleMois="Mois de début"
              />
              <FormField
                control={form.control}
                name="sansFin"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex min-h-12 items-center gap-3">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={(valeur) => field.onChange(valeur === true)}
                          className="size-6"
                        />
                      </FormControl>
                      <FormLabel className="text-sm font-normal">
                        Sans mois de fin
                      </FormLabel>
                    </div>
                  </FormItem>
                )}
              />
              {sansFin ? null : (
                <MoisEtAnnee
                  control={form.control}
                  mois="moisFin"
                  annee="anneeFin"
                  annees={contexte.annees}
                  libelleMois="Mois de fin"
                />
              )}
              <FormField
                control={form.control}
                name="motif"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Motif</FormLabel>
                    <FormControl>
                      <textarea {...field} className={zone} maxLength={500} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <p className="text-sm text-muted-foreground">
                Le membre passe au statut Suspendu.
              </p>
              <Alerte message={form.formState.errors.root?.message} />
            </div>
            <Pied enCours={enCours} libelle="Confirmer la suspension" />
          </form>
        </Form>
      ) : (
        <div className="flex flex-col gap-3 px-4 pb-4">
          <p>Un démissionnaire ne peut pas être suspendu.</p>
          <DrawerClose asChild>
            <Button type="button" variant="outline" size="lg" className="w-full">
              Fermer
            </Button>
          </DrawerClose>
        </div>
      )}
    </Coquille>
  );
}

function TiroirReactivation({
  contexte,
  ouvert,
  onFermer,
}: {
  contexte: ContexteFiche;
  ouvert: boolean;
  onFermer: () => void;
}) {
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useALouverture(ouvert, () => {
    setEnCours(false);
    setMessage(null);
  });

  function changer(suivant: boolean) {
    if (!suivant && enCours) return;
    if (!suivant) onFermer();
  }

  async function confirmer() {
    if (enCours) return;
    setEnCours(true);
    setMessage(null);
    try {
      const resultat = await reactiver({ membreId: contexte.id });
      if (!resultat.ok) {
        setMessage(resultat.message ?? "La réactivation n'a pas abouti.");
        return;
      }
      notifierSucces("Membre réactivé.");
      onFermer();
      router.refresh();
    } catch {
      setMessage("La réactivation n'a pas abouti. Réessayez.");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <Coquille
      ouvert={ouvert}
      onOuvertChange={changer}
      titre="Réactiver"
      description={contexte.nomAffiche}
    >
      <div className="flex flex-col gap-3 px-4">
        <p className="text-base">{contexte.texteReprise}</p>
        <Alerte message={message ?? undefined} />
      </div>
      <DrawerFooter>
        {contexte.reprisePossible ? (
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={enCours}
            onClick={() => void confirmer()}
          >
            {enCours ? "Enregistrement…" : "Confirmer la réactivation"}
          </Button>
        ) : null}
        <DrawerClose asChild>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            disabled={enCours}
          >
            {contexte.reprisePossible ? "Annuler" : "Fermer"}
          </Button>
        </DrawerClose>
      </DrawerFooter>
    </Coquille>
  );
}

function TiroirDemission({
  contexte,
  ouvert,
  onFermer,
}: {
  contexte: ContexteFiche;
  ouvert: boolean;
  onFermer: () => void;
}) {
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const [apercu, setApercu] = useState<{ cle: string; texte: string } | null>(
    null,
  );
  const defaut = useMemo(
    () => ({
      membreId: contexte.id,
      mois: contexte.moisDefaut.mois,
      annee: contexte.moisDefaut.annee,
    }),
    [contexte],
  );
  const form = useForm<SaisieDemission>({
    resolver: resolverZod(() =>
      import("@/lib/membres/statuts-schema").then(
        (module) => module.schemaDemission,
      ),
    ),
    defaultValues: defaut,
  });
  const mois = form.watch("mois");
  const annee = form.watch("annee");
  const dette =
    apercu && apercu.cle === `${annee}-${mois}` ? apercu.texte : null;

  useALouverture(ouvert, () => {
    form.reset(defaut);
    setApercu(null);
    setEnCours(false);
  });

  function changer(suivant: boolean) {
    if (!suivant && enCours) return;
    if (!suivant) onFermer();
  }

  async function onSubmit(valeurs: SaisieDemission) {
    if (enCours) return;
    setEnCours(true);
    form.clearErrors("root");
    const cle = `${valeurs.annee}-${valeurs.mois}`;
    try {
      if (!apercu || apercu.cle !== cle) {
        const resultat = await apercuDemission(valeurs);
        if (!resultat.ok) {
          appliquerEchec(form, resultat);
          return;
        }
        setApercu({ cle: resultat.cle, texte: resultat.texte });
        return;
      }

      const resultat = await demissionner(valeurs);
      if (!resultat.ok) {
        appliquerEchec(form, resultat);
        return;
      }
      notifierSucces("Démission enregistrée.");
      onFermer();
      router.refresh();
    } catch {
      form.setError("root", {
        message: "La démission n'a pas abouti. Réessayez.",
      });
    } finally {
      setEnCours(false);
    }
  }

  return (
    <Coquille
      ouvert={ouvert}
      onOuvertChange={changer}
      titre="Démission"
      description={contexte.nomAffiche}
    >
      {contexte.peutChangerStatut ? (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="flex flex-col gap-4 px-4">
              <MoisEtAnnee
                control={form.control}
                mois="mois"
                annee="annee"
                annees={contexte.annees}
                libelleMois="Mois de démission"
              />
              {dette ? (
                <div className="rounded-xl bg-muted p-4" role="status">
                  <p className="text-base font-medium">{dette}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Vérifiez ce montant avant de confirmer. Les mois après la
                    démission ne sont plus dus.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  La dette qui restera due s&apos;affiche avant la confirmation.
                </p>
              )}
              <Alerte message={form.formState.errors.root?.message} />
            </div>
            <Pied
              enCours={enCours}
              variant="destructive"
              libelle={dette ? "Confirmer la démission" : "Afficher la dette"}
            />
          </form>
        </Form>
      ) : (
        <div className="flex flex-col gap-3 px-4 pb-4">
          <p>Ce membre a déjà démissionné.</p>
          <DrawerClose asChild>
            <Button type="button" variant="outline" size="lg" className="w-full">
              Fermer
            </Button>
          </DrawerClose>
        </div>
      )}
    </Coquille>
  );
}

function TiroirSolde({
  contexte,
  ouvert,
  onFermer,
}: {
  contexte: ContexteFiche;
  ouvert: boolean;
  onFermer: () => void;
}) {
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const exigeMotif = contexte.verrouille && contexte.estAdmin;
  const defaut = useMemo(
    () => ({
      membreId: contexte.id,
      sens: contexte.soldeSens,
      montant: contexte.soldeMontant,
      motif: "",
    }),
    [contexte],
  );
  const form = useForm<SaisieSolde>({
    resolver: resolverZod(() =>
      import("@/lib/membres/statuts-schema").then((module) =>
        module.creerSchemaSolde(exigeMotif),
      ),
    ),
    defaultValues: defaut,
  });
  const sens = form.watch("sens");
  const montant = form.watch("montant");
  const apercu = libelleSaisieSolde(sens, montant);

  useALouverture(ouvert, () => {
    form.reset(defaut);
    setEnCours(false);
  });

  function changer(suivant: boolean) {
    if (!suivant && enCours) return;
    if (!suivant) onFermer();
  }

  async function onSubmit(valeurs: SaisieSolde) {
    if (enCours) return;
    setEnCours(true);
    form.clearErrors("root");
    try {
      const resultat: ResultatFiche = await enregistrerSolde(valeurs);
      if (!resultat.ok) {
        appliquerEchec(form, resultat);
        return;
      }
      notifierSucces("Solde d'ouverture enregistré.");
      onFermer();
      router.refresh();
    } catch {
      form.setError("root", {
        message: "L'enregistrement n'a pas abouti. Réessayez.",
      });
    } finally {
      setEnCours(false);
    }
  }

  const lectureSeule = contexte.verrouille && !contexte.estAdmin;

  return (
    <Coquille
      ouvert={ouvert}
      onOuvertChange={changer}
      titre="Solde d'ouverture"
      description={contexte.nomAffiche}
    >
      {lectureSeule ? (
        <div className="flex flex-col gap-3 px-4 pb-4">
          <p className="text-base">Solde actuel : {contexte.soldeLibelle}</p>
          <p className="text-sm text-muted-foreground">
            Ce solde est verrouillé : un versement de cotisation existe déjà.
            Seul un administrateur peut le modifier, avec un motif.
          </p>
          <DrawerClose asChild>
            <Button type="button" variant="outline" size="lg" className="w-full">
              Fermer
            </Button>
          </DrawerClose>
        </div>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="flex flex-col gap-4 px-4">
              <p className="text-sm">
                Solde actuel :{" "}
                <span className="font-medium">{contexte.soldeLibelle}</span>
              </p>
              {contexte.verrouille ? (
                <p className="text-sm text-muted-foreground">
                  Un versement de cotisation existe déjà. Le déverrouillage
                  demande un motif.
                </p>
              ) : null}
              <FormField
                control={form.control}
                name="sens"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sens du solde</FormLabel>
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
                        variant={field.value === "avance" ? "default" : "outline"}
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
                name="montant"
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
              {apercu ? (
                <p className="text-sm text-muted-foreground">{apercu}</p>
              ) : null}
              {exigeMotif ? (
                <FormField
                  control={form.control}
                  name="motif"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Motif du déverrouillage</FormLabel>
                      <FormControl>
                        <textarea {...field} className={zone} maxLength={500} />
                      </FormControl>
                      <p className="text-sm text-muted-foreground">
                        10 caractères au moins.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}
              <Alerte message={form.formState.errors.root?.message} />
            </div>
            <Pied
              enCours={enCours}
              libelle={
                exigeMotif
                  ? "Confirmer le déverrouillage"
                  : "Confirmer le solde"
              }
            />
          </form>
        </Form>
      )}
    </Coquille>
  );
}

function TiroirPin({
  contexte,
  ouvert,
  onFermer,
}: {
  contexte: ContexteFiche;
  ouvert: boolean;
  onFermer: () => void;
}) {
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [resultat, setResultat] = useState<{
    pin: string;
    texte: string;
    lien: string;
  } | null>(null);

  useALouverture(ouvert, () => {
    setEnCours(false);
    setMessage(null);
    setResultat(null);
  });

  function changer(suivant: boolean) {
    if (!suivant && enCours) return;
    if (!suivant) {
      setResultat(null);
      onFermer();
    }
  }

  async function confirmer() {
    if (enCours) return;
    setEnCours(true);
    setMessage(null);
    try {
      const reponse = await reinitialiserPin({ membreId: contexte.id });
      if (!reponse.ok) {
        setMessage(reponse.message ?? "La réinitialisation n'a pas abouti.");
        return;
      }
      setResultat({
        pin: reponse.pin,
        texte: reponse.texte,
        lien: reponse.lien,
      });
      router.refresh();
    } catch {
      setMessage("La réinitialisation n'a pas abouti. Réessayez.");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <Coquille
      ouvert={ouvert}
      onOuvertChange={changer}
      titre="Réinitialiser le PIN"
      description={contexte.nomAffiche}
    >
      {resultat ? (
        <div className="flex flex-col gap-4 px-4 pb-4">
          <p className="text-center text-sm text-muted-foreground">
            Code provisoire
          </p>
          <p
            className="text-center font-mono text-3xl font-semibold tabular-nums"
            aria-live="polite"
          >
            {resultat.pin}
          </p>
          <p className="text-sm text-muted-foreground">
            Notez-le maintenant : il ne sera plus affiché après la fermeture.
            L&apos;ancien code ne fonctionne plus.
          </p>
          <EcranTexte
            texte={resultat.texte}
            lien={resultat.lien}
            libelleLien="Envoyer sur WhatsApp"
          />
          <DrawerClose asChild>
            <Button type="button" variant="outline" size="lg" className="w-full">
              Fermer
            </Button>
          </DrawerClose>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 px-4">
            <p className="text-base">
              Un code provisoire de 6 chiffres remplace l&apos;ancien. Il est
              affiché une seule fois.
            </p>
            <Alerte message={message ?? undefined} />
          </div>
          <DrawerFooter>
            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={enCours}
              onClick={() => void confirmer()}
            >
              {enCours ? "Génération…" : "Confirmer la réinitialisation"}
            </Button>
            <DrawerClose asChild>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                disabled={enCours}
              >
                Annuler
              </Button>
            </DrawerClose>
          </DrawerFooter>
        </>
      )}
    </Coquille>
  );
}

function TiroirIdentite({
  contexte,
  ouvert,
  onFermer,
}: {
  contexte: ContexteFiche;
  ouvert: boolean;
  onFermer: () => void;
}) {
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const annees = useMemo(() => {
    const listeAnnees: string[] = [];
    for (
      let annee = contexte.anneeNaissanceMax;
      annee >= ANNEES_NAISSANCE_MIN;
      annee -= 1
    ) {
      listeAnnees.push(String(annee));
    }
    return listeAnnees;
  }, [contexte.anneeNaissanceMax]);
  const defaut = useMemo(
    () => ({
      membreId: contexte.id,
      nom: contexte.nom,
      prenom: contexte.prenom,
      telephone: contexte.telephone,
      jour: contexte.naissance.jour,
      mois: contexte.naissance.mois,
      annee: contexte.naissance.annee,
    }),
    [contexte],
  );
  const form = useForm<SaisieIdentite>({
    resolver: resolverZod(() =>
      import("@/lib/membres/statuts-schema").then((module) =>
        module.creerSchemaIdentite(
          new Date(`${contexte.aujourdhui}T00:00:00.000Z`),
        ),
      ),
    ),
    defaultValues: defaut,
  });

  useALouverture(ouvert, () => {
    form.reset(defaut);
    setEnCours(false);
  });

  function changer(suivant: boolean) {
    if (!suivant && enCours) return;
    if (!suivant) onFermer();
  }

  async function onSubmit(valeurs: SaisieIdentite) {
    if (enCours) return;
    setEnCours(true);
    form.clearErrors("root");
    try {
      const resultat = await modifierIdentite(valeurs);
      if (!resultat.ok) {
        appliquerEchec(form, resultat);
        return;
      }
      notifierSucces("Infos du membre enregistrées.");
      onFermer();
      router.refresh();
    } catch {
      form.setError("root", {
        message: "La modification n'a pas abouti. Réessayez.",
      });
    } finally {
      setEnCours(false);
    }
  }

  return (
    <Coquille
      ouvert={ouvert}
      onOuvertChange={changer}
      titre="Corriger les infos du membre"
      description={`${contexte.nomAffiche} — nom, prénom, WhatsApp et date de naissance`}
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <div className="flex flex-col gap-4 px-4 pb-2">
            <FormField
              control={form.control}
              name="nom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nom</FormLabel>
                  <FormControl>
                    <Input {...field} autoComplete="family-name" autoCapitalize="words" />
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
                    <Input {...field} autoComplete="given-name" autoCapitalize="words" />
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
                  <FormControl>
                    <Input
                      {...field}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Date de naissance</legend>
              <div className="grid grid-cols-3 gap-2">
                <FormField
                  control={form.control}
                  name="jour"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="sr-only">Jour</FormLabel>
                      <FormControl>
                        <select className={liste} {...field}>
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
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="mois"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="sr-only">Mois</FormLabel>
                      <FormControl>
                        <select className={liste} {...field}>
                          {MOIS.map((item) => (
                            <option key={item.valeur} value={item.valeur}>
                              {item.libelle}
                            </option>
                          ))}
                        </select>
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="annee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="sr-only">Année</FormLabel>
                      <FormControl>
                        <select className={liste} {...field}>
                          {annees.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              {form.formState.errors.jour?.message ||
              form.formState.errors.mois?.message ||
              form.formState.errors.annee?.message ? (
                <p className="text-sm font-medium text-destructive">
                  {form.formState.errors.jour?.message ||
                    form.formState.errors.mois?.message ||
                    form.formState.errors.annee?.message}
                </p>
              ) : null}
            </fieldset>
            <Alerte message={form.formState.errors.root?.message} />
          </div>
          <Pied enCours={enCours} libelle="Enregistrer les infos" />
        </form>
      </Form>
    </Coquille>
  );
}

export function TiroirsFiche({
  contexte,
  action,
  onFermer,
}: {
  contexte: ContexteFiche;
  action: ActionFiche | null;
  onFermer: () => void;
}) {
  return (
    <>
      <TiroirSuspension
        contexte={contexte}
        ouvert={action === "suspendre"}
        onFermer={onFermer}
      />
      <TiroirReactivation
        contexte={contexte}
        ouvert={action === "reactiver"}
        onFermer={onFermer}
      />
      <TiroirDemission
        contexte={contexte}
        ouvert={action === "demission"}
        onFermer={onFermer}
      />
      <TiroirSolde
        contexte={contexte}
        ouvert={action === "solde"}
        onFermer={onFermer}
      />
      <TiroirPin
        contexte={contexte}
        ouvert={action === "pin"}
        onFermer={onFermer}
      />
      <TiroirIdentite
        contexte={contexte}
        ouvert={action === "identite"}
        onFermer={onFermer}
      />
    </>
  );
}
