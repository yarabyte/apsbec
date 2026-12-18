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

export function BoutonsPartage({ url, message }: { url: string; message: string }) {
  const [copie, setCopie] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-xl border border-border bg-secondary/50 px-3 py-3 text-sm break-all">
        {url}
      </p>
      <BulleMessageWhatsApp
        texte={message}
        ariaLabel="Aperçu du message d'invitation"
        maxHauteur="max-h-56"
        compact
      />
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          onClick={() => {
            void copierTexte(url).then((ok) => {
              setCopie(ok);
              setErreur(
                ok ? null : "La copie a échoué. Sélectionnez le lien à la main.",
              );
            });
          }}
        >
          {copie ? "Copié" : "Copier"}
        </Button>
        <Button asChild size="lg" className="w-full">
          <a
            href={lienGroupeWhatsApp(message)}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
        </Button>
      </div>
      {copie ? (
        <p className="sr-only" aria-live="polite">
          Lien copié.
        </p>
      ) : null}
      {erreur ? (
        <p role="alert" className="text-sm text-destructive">
          {erreur}
        </p>
      ) : null}
    </div>
  );
}
