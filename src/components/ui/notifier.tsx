"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from "react";

let demande = false;
const ecouteurs = new Set<() => void>();
const file: string[] = [];

function souscrire(ecouteur: () => void) {
  ecouteurs.add(ecouteur);
  return () => {
    ecouteurs.delete(ecouteur);
  };
}

function publier() {
  demande = true;
  for (const ecouteur of ecouteurs) ecouteur();
}

export function PorteNotifications() {
  const actif = useSyncExternalStore(souscrire, () => demande, () => false);
  if (!actif) return null;
  return <Chargeur />;
}

function Chargeur() {
  const [Toaster, setToaster] = useState<ComponentType | null>(null);

  useEffect(() => {
    void import("@/components/ui/sonner").then((module) => {
      setToaster(() => module.Toaster);
    });
  }, []);

  return Toaster ? <Toaster /> : null;
}

export function notifierSucces(message: string) {
  file.push(message);
  publier();
  void import("sonner").then(({ toast }) => {
    const messages = file.splice(0, file.length);
    for (const texte of messages) toast.success(texte);
  });
}
