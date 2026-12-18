import Link from "next/link";
import type { ReactNode } from "react";

export function EcranSectionReglage({
  description,
  children,
}: {
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/reglages"
        className="inline-flex min-h-12 w-fit items-center text-sm font-medium text-primary touch-manipulation"
      >
        ← Réglages
      </Link>
      {description ? (
        <p className="text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      <div className="flex flex-col gap-4 rounded-xl bg-card p-4 surface">
        {children}
      </div>
    </div>
  );
}
