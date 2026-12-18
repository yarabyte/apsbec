import { Fragment, type ReactNode } from "react";
import MessageCircle from "lucide-react/icons/message-circle";

import {
  lignesWhatsApp,
  type SegmentWhatsApp,
} from "@/lib/whatsapp/formatage";
import { cn } from "@/lib/utils";

function renduSegment(segment: SegmentWhatsApp, cle: string): ReactNode {
  if (segment.type === "gras") {
    return (
      <strong key={cle} className="font-semibold">
        {segment.contenu}
      </strong>
    );
  }
  if (segment.type === "italique") {
    return (
      <em key={cle} className="italic text-foreground/85">
        {segment.contenu}
      </em>
    );
  }
  return <Fragment key={cle}>{segment.contenu}</Fragment>;
}

function RenduTexteWhatsApp({ texte }: { texte: string }) {
  const lignes = lignesWhatsApp(texte);
  return (
    <>
      {lignes.map((segments, indexLigne) => (
        <Fragment key={`l-${indexLigne}`}>
          {indexLigne > 0 ? "\n" : null}
          {segments.map((segment, indexSegment) =>
            renduSegment(segment, `s-${indexLigne}-${indexSegment}`),
          )}
        </Fragment>
      ))}
    </>
  );
}

export function BulleMessageWhatsApp({
  texte,
  ariaLabel = "Aperçu du message WhatsApp",
  className,
  maxHauteur = "max-h-80",
  compact,
}: {
  texte: string;
  ariaLabel?: string;
  className?: string;
  maxHauteur?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl ring-1 ring-border",
        className,
      )}
    >
      <div className="flex items-center gap-2 bg-primary px-3 py-2.5 text-primary-foreground">
        <MessageCircle className="size-4 shrink-0" aria-hidden />
        <span className="text-xs font-medium tracking-wide">
          Aperçu WhatsApp
        </span>
      </div>
      <div
        className={cn(
          "overflow-y-auto bg-[#dfe9e1] p-3",
          compact ? "p-2.5" : "p-3",
          maxHauteur,
        )}
        style={{
          backgroundImage:
            "radial-gradient(circle at 12px 12px, rgb(39 159 20 / 0.12) 1.5px, transparent 2px)",
          backgroundSize: "22px 22px",
        }}
      >
        <div
          className={cn(
            "rounded-2xl rounded-bl-md bg-card text-card-foreground shadow-[0_1px_2px_rgb(35_17_17_/_0.08)] ring-1 ring-black/5",
            compact ? "px-3 py-2.5" : "px-3.5 py-3",
          )}
        >
          <div
            aria-label={ariaLabel}
            className="whitespace-pre-wrap break-words font-sans text-[15px] leading-[1.45]"
          >
            <RenduTexteWhatsApp texte={texte} />
          </div>
        </div>
      </div>
    </div>
  );
}
