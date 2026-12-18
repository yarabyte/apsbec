"use client";

import { LucideProvider } from "lucide-react";
import type { ReactNode } from "react";

/** Trait fin pour toutes les icônes Lucide (défaut Lucide = 2). */
export const TRAIT_ICONE = 1.5;

export function ThemeIcons({ children }: { children: ReactNode }) {
  return (
    <LucideProvider strokeWidth={TRAIT_ICONE}>{children}</LucideProvider>
  );
}
