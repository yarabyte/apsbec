"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { BulleMessageWhatsApp } from "@/components/whatsapp/bulle-message";
import { lienGroupeWhatsApp } from "@/lib/whatsapp/lien";

function copierRepli(texte: string): boolean {
  const zone = document.createElement("textarea");
  zone.value = texte;
  zone.setAttribute("readonly", "");
  zone.style.position = "fixed";
  zone.style.top = "0";
  zone.style.left = "0";
  zone.style.opacity = "0";
  document.body.appendChild(zone);
  zone.focus();
  zone.select();
  zone.setSelectionRange(0, zone.value.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(zone);
  return ok;
}

async function copierTexte(texte: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texte);
      return true;
    }
  } catch {
    // Le repli couvre les navigateurs qui refusent l'API.
  }
  return copierRepli(texte);
}

function Actions({
  texte,
  identifiant,
  copieId,
  surCopie,
}: {
  texte: string;
  identifiant: string;
  copieId: string | null;
  surCopie: (identifiant: string, ok: boolean) => void;
}) {
  const copie = copieId === identifiant;
  return (
    <div className="flex flex-col gap-3">
      <Button asChild size="lg" className="w-full">
        <a
          href={lienGroupeWhatsApp(texte)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ouvrir WhatsApp
        </a>
      </Button>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={() => {
          void copierTexte(texte).then((ok) => surCopie(identifiant, ok));
        }}
      >
        {copie ? "Copié" : "Copier"}
      </Button>
    </div>
  );
}

export function ApercuListe({
  texte,
  compte,
  messages,
}: {
  texte: string;
  compte: string;
  messages: string[];
}) {
  const [copieId, setCopieId] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const decoupe = messages.length > 1;

  function surCopie(identifiant: string, ok: boolean) {
    if (ok) {
      setCopieId(identifiant);
      setErreur(null);
      return;
    }
    setCopieId(null);
    setErreur("La copie a échoué. Sélectionnez le texte à la main.");
  }

  return (
    <div className="flex flex-col gap-4">
      <BulleMessageWhatsApp
        texte={texte}
        ariaLabel="Aperçu de la liste"
        maxHauteur="max-h-96"
      />
      <p className="text-sm text-muted-foreground tabular-nums">{compte}</p>
      <Actions
        texte={texte}
        identifiant="complet"
        copieId={copieId}
        surCopie={surCopie}
      />
      {copieId === "complet" ? (
        <p className="sr-only" aria-live="polite">
          Texte copié.
        </p>
      ) : null}
      {erreur ? (
        <p role="alert" className="text-sm text-destructive">
          {erreur}
        </p>
      ) : null}
      {decoupe ? (
        <section className="flex flex-col gap-4 border-t border-border pt-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold">Messages numérotés</h2>
            <p className="text-sm text-muted-foreground">
              Le texte dépasse 4{"\u00A0"}000 caractères. Découpé en{" "}
              {messages.length} messages, sans couper une ligne de membre.
            </p>
          </div>
          {messages.map((message, index) => {
            const numero = index + 1;
            const identifiant = `message-${numero}`;
            return (
              <article
                key={identifiant}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-secondary/30 p-3"
              >
                <h3 className="text-sm font-medium">
                  Message {numero}/{messages.length}
                </h3>
                <BulleMessageWhatsApp
                  texte={message}
                  ariaLabel={`Aperçu du message ${numero}`}
                  maxHauteur="max-h-56"
                  compact
                />
                <Actions
                  texte={message}
                  identifiant={identifiant}
                  copieId={copieId}
                  surCopie={surCopie}
                />
              </article>
            );
          })}
        </section>
      ) : null}
    </div>
  );
}
