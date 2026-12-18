"use client";

import { useState } from "react";
import Ellipsis from "lucide-react/icons/ellipsis";

import {
  TiroirsFiche,
  type ActionFiche,
} from "@/components/membres/tiroirs-fiche";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ContexteFiche } from "@/lib/membres/statuts";

const ACTIONS: { id: ActionFiche; libelle: string; destructif?: boolean }[] = [
  { id: "suspendre", libelle: "Suspendre" },
  { id: "reactiver", libelle: "Réactiver" },
  { id: "demission", libelle: "Démission", destructif: true },
  { id: "solde", libelle: "Solde d'ouverture" },
  { id: "pin", libelle: "Réinitialiser le PIN" },
  { id: "identite", libelle: "Corriger nom, prénom et numéro" },
];

export function MenuFiche({ contexte }: { contexte: ContexteFiche }) {
  const [action, setAction] = useState<ActionFiche | null>(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Autres actions"
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          {ACTIONS.map((item) => (
            <DropdownMenuItem
              key={item.id}
              variant={item.destructif ? "destructive" : "default"}
              className="min-h-12 text-base"
              onSelect={() => {
                window.setTimeout(() => setAction(item.id), 0);
              }}
            >
              {item.libelle}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <TiroirsFiche
        contexte={contexte}
        action={action}
        onFermer={() => setAction(null)}
      />
    </>
  );
}
