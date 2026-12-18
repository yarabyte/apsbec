"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { connecter } from "@/app/(public)/connexion/actions";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { MESSAGE_PIN_OUBLIE } from "@/lib/auth/constantes";
import type { schemaConnexion } from "@/lib/auth/schemas";
import { resolverZod } from "@/lib/forms/resolver-differe";

type Valeurs = z.infer<typeof schemaConnexion>;

function chiffres(valeur: string) {
  return valeur.replace(/\D/g, "").slice(0, 6);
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

export function FormulaireConnexion({
  lienTresorier,
}: {
  lienTresorier: string | null;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [pinVisible, setPinVisible] = useState(false);
  const alerte = useRef<HTMLParagraphElement>(null);
  const form = useForm<Valeurs>({
    resolver: resolverZod(() =>
      import("@/lib/auth/schemas").then((module) => module.schemaConnexion),
    ),
    defaultValues: { telephone: "", pin: "" },
  });

  async function onSubmit(valeurs: Valeurs) {
    setMessage(null);
    const resultat = await connecter(valeurs);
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
    window.location.assign(resultat.vers);
  }

  useEffect(() => {
    if (!message) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    alerte.current?.scrollIntoView({ block: "center" });
  }, [message]);

  const lienOublie = (
    <span className="inline-flex min-h-12 items-center justify-center text-center text-sm font-medium text-primary">
      {MESSAGE_PIN_OUBLIE}
    </span>
  );

  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        {message ? (
          <p
            ref={alerte}
            role="alert"
            className="rounded-xl bg-destructive/10 px-3 py-3 text-sm font-medium text-destructive"
          >
            {message}
          </p>
        ) : null}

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
              <FormMessage />
            </FormItem>
          )}
        />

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
                    autoComplete="current-password"
                    pattern="[0-9]*"
                    maxLength={6}
                    className="h-14 bg-secondary/70 pr-14 pl-11 tracking-[0.3em]"
                    onChange={(event) => {
                      setMessage(null);
                      field.onChange(chiffres(event.target.value));
                    }}
                  />
                </FormControl>
                <button
                  type="button"
                  className="absolute top-1/2 right-1 flex size-12 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground"
                  aria-label={
                    pinVisible ? "Masquer le code" : "Afficher le code"
                  }
                  aria-pressed={pinVisible}
                  onClick={() => setPinVisible((visible) => !visible)}
                >
                  {pinVisible ? <IconeOeilBarre /> : <IconeOeil />}
                </button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          size="lg"
          className="mt-1 w-full text-base"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? "Connexion…" : "Se connecter"}
        </Button>

        <Link
          href="/inscription"
          className="inline-flex h-14 items-center justify-center rounded-xl border border-border bg-card text-sm font-semibold text-foreground"
        >
          Créer un compte
        </Link>

        {lienTresorier ? (
          <a href={lienTresorier} className="flex justify-center">
            {lienOublie}
          </a>
        ) : (
          <span className="flex justify-center">{lienOublie}</span>
        )}
      </form>
    </Form>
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
