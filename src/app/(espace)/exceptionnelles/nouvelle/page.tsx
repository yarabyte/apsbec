import type { Metadata } from "next";
import Link from "next/link";
import { Role } from "@prisma/client";

import { FormulaireCreation } from "@/components/exceptionnelles/formulaire-creation";
import { requireRole } from "@/lib/auth/session";
import { membresActifs } from "@/server/exceptionnelles";

export const metadata: Metadata = {
  title: "Nouvelle cotisation",
};

export default async function PageNouvelleCotisation() {
  await requireRole(Role.TRESORIER, Role.ADMIN);
  const membres = await membresActifs();

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/exceptionnelles"
        className="inline-flex min-h-12 items-center text-sm font-medium text-primary"
      >
        Toutes les cotisations
      </Link>
      <FormulaireCreation membres={membres} />
    </div>
  );
}
