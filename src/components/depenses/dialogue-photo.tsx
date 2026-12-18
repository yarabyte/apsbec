"use client";

import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function DialoguePhoto({
  id,
  libelle,
  onClose,
}: {
  id: string;
  libelle: string;
  onClose: () => void;
}) {
  const [ouvert, setOuvert] = useState(true);
  const src = `/api/justificatifs/${id}`;

  return (
    <Dialog
      open={ouvert}
      onOpenChange={(valeur) => {
        setOuvert(valeur);
        if (!valeur) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Justificatif</DialogTitle>
          <DialogDescription>{libelle}</DialogDescription>
        </DialogHeader>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={libelle}
          className="max-h-[70dvh] w-full rounded-md object-contain"
        />
      </DialogContent>
    </Dialog>
  );
}
