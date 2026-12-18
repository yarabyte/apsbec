"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { BulleMessageWhatsApp } from "@/components/whatsapp/bulle-message";
import { lienGroupeWhatsApp } from "@/lib/whatsapp/lien";

async function copierTexte(texte: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texte);
      return true;
    }
  } catch {
    // repli ci-dessous
  }
  const zone = document.createElement("textarea");
  zone.value = texte;
  zone.setAttribute("readonly", "");
  zone.style.position = "fixed";
  zone.style.opacity = "0";
  document.body.appendChild(zone);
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

export function PartageMesures({ texte }: { texte: string }) {
  const [copie, setCopie] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <BulleMessageWhatsApp
        texte={texte}
        ariaLabel="Aperçu du message de mesures"
        maxHauteur="max-h-48"
        compact
      />
      <Button asChild size="lg" className="w-full">
        <a
          href={lienGroupeWhatsApp(texte)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Partager sur WhatsApp
        </a>
      </Button>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={() => {
          void copierTexte(texte).then((ok) => setCopie(ok));
        }}
      >
        {copie ? "Copié" : "Copier"}
      </Button>
    </div>
  );
}
