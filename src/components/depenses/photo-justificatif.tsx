"use client";

import { useState, type ComponentType } from "react";

import { cn } from "@/lib/utils";

type Dialogue = ComponentType<{
  id: string;
  libelle: string;
  onClose: () => void;
}>;

export function PhotoJustificatif({
  id,
  libelle,
  taille = "mini",
}: {
  id: string;
  libelle: string;
  taille?: "mini" | "large";
}) {
  const [Dialogue, setDialogue] = useState<Dialogue | null>(null);
  const src = `/api/justificatifs/${id}`;

  return (
    <>
      <button
        type="button"
        className={cn(
          "overflow-hidden rounded-lg bg-muted surface touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          taille === "large" ? "h-40 w-full" : "size-20 shrink-0",
        )}
        aria-label={`Agrandir le justificatif : ${libelle}`}
        onClick={() => {
          void import("@/components/depenses/dialogue-photo").then((module) => {
            setDialogue(() => module.DialoguePhoto);
          });
        }}
      >
        {/* La photo est servie après contrôle du rôle, hors de next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="size-full object-cover" />
      </button>
      {Dialogue ? (
        <Dialogue id={id} libelle={libelle} onClose={() => setDialogue(null)} />
      ) : null}
    </>
  );
}
