import type { ReactNode } from "react";

export function TexteProvisoire({ children }: { children: ReactNode }) {
  return (
    <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>
  );
}