"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { BulleMessageWhatsApp } from "@/components/whatsapp/bulle-message";

export function EcranTexte({
  texte,
  lien,
  libelleLien = "Envoyer sur WhatsApp",
  children,
}: {
  texte: string;
  lien: string | null;
  libelleLien?: string;
  children?: ReactNode;
}) {
  const [copie, setCopie] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function copier() {
    setErreur(null);
    try {
      await navigator.clipboard.writeText(texte);
      setCopie(true);
    } catch {
      setCopie(false);
      setErreur("La copie a échoué. Sélectionnez le texte à la main.");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <BulleMessageWhatsApp texte={texte} />
      {lien ? (
        <Button asChild size="lg" className="w-full">
          <a href={lien} target="_blank" rel="noopener noreferrer">
            {libelleLien}
          </a>
        </Button>
      ) : null}
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={() => void copier()}
      >
        {copie ? "Copié" : "Copier"}
      </Button>
      {erreur ? (
        <p role="alert" className="text-sm text-destructive">
          {erreur}
        </p>
      ) : null}
      {copie ? (
        <p className="sr-only" aria-live="polite">
          Texte copié.
        </p>
      ) : null}
      {children}
    </div>
  );
}
