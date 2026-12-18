import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function RecuIntrouvable() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Reçu introuvable</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Ce reçu n&apos;est pas dans votre liste.
      </p>
      <Button asChild size="lg" className="w-full">
        <Link href="/mes-recus">Tous mes reçus</Link>
      </Button>
    </div>
  );
}
