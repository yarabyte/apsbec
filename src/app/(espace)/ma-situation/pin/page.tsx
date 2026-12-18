import type { Metadata } from "next";
import Link from "next/link";

import { FormulairePin } from "@/components/espace/formulaire-pin";
import { aRoleBureau } from "@/lib/auth/roles";
import { exigePinSix } from "@/lib/auth/pin";
import { requireSession } from "@/lib/auth/session";
import { messageNouveauPin } from "@/lib/espace/pin-schema";

export const metadata: Metadata = {
  title: "Code PIN",
};

export default async function PageChangerPin() {
  const session = await requireSession();
  const sixChiffres = exigePinSix(session.membre.roles);
  const obligatoire = session.membre.pinAChanger;
  const retour = aRoleBureau(session.membre.roles) ? "/accueil" : "/ma-situation";

  return (
    <div className="flex flex-col gap-4">
      {obligatoire ? null : (
        <Link
          href={retour}
          className="inline-flex min-h-12 items-center text-sm font-medium text-primary"
        >
          Retour
        </Link>
      )}
      <p className="text-sm leading-relaxed text-muted-foreground">
        {obligatoire
          ? "Votre rôle exige un code à 6 chiffres. Changez-le pour continuer."
          : "Saisissez votre code actuel, puis le nouveau code deux fois."}{" "}
        {messageNouveauPin(sixChiffres)}
      </p>
      <FormulairePin sixChiffres={sixChiffres} />
    </div>
  );
}
