import type { CleIcone } from "@/components/app-shell/onglets";

type Forme =
  | { t: "p"; d: string }
  | { t: "c"; cx: string; cy: string; r: string }
  | { t: "r"; x: string; y: string; w: string; h: string; rx: string };

const ICONES: Record<CleIcone | "ellipsis" | "logout" | "chevron", Forme[]> = {
  accueil: [
    { t: "p", d: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" },
    {
      t: "p",
      d: "M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
    },
  ],
  membres: [
    { t: "p", d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" },
    { t: "c", cx: "9", cy: "7", r: "4" },
    { t: "p", d: "M22 21v-2a4 4 0 0 0-3-3.87" },
    { t: "p", d: "M16 3.128a4 4 0 0 1 0 7.744" },
  ],
  encaisser: [
    { t: "p", d: "M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17" },
    {
      t: "p",
      d: "m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9",
    },
    { t: "p", d: "m2 16 6 6" },
    { t: "c", cx: "16", cy: "9", r: "2.9" },
    { t: "c", cx: "6", cy: "5", r: "3" },
  ],
  caisse: [
    {
      t: "p",
      d: "M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1",
    },
    { t: "p", d: "M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" },
  ],
  listes: [
    { t: "p", d: "M3 5h.01" },
    { t: "p", d: "M3 12h.01" },
    { t: "p", d: "M3 19h.01" },
    { t: "p", d: "M8 5h13" },
    { t: "p", d: "M8 12h13" },
    { t: "p", d: "M8 19h13" },
  ],
  depenses: [
    { t: "r", x: "8", y: "2", w: "8", h: "4", rx: "1" },
    {
      t: "p",
      d: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",
    },
    { t: "p", d: "m9 14 2 2 4-4" },
  ],
  reglages: [
    {
      t: "p",
      d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",
    },
    { t: "c", cx: "12", cy: "12", r: "3" },
  ],
  situation: [
    { t: "c", cx: "12", cy: "12", r: "10" },
    { t: "c", cx: "12", cy: "10", r: "3" },
    { t: "p", d: "M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" },
  ],
  recus: [
    { t: "p", d: "M12 17V7" },
    { t: "p", d: "M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8" },
    {
      t: "p",
      d: "M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z",
    },
  ],
  exceptionnelles: [
    {
      t: "p",
      d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",
    },
    { t: "p", d: "M20 2v4" },
    { t: "p", d: "M22 4h-4" },
    { t: "c", cx: "4", cy: "20", r: "2" },
  ],
  mesures: [
    { t: "p", d: "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" },
  ],
  ellipsis: [
    { t: "c", cx: "12", cy: "12", r: "1" },
    { t: "c", cx: "19", cy: "12", r: "1" },
    { t: "c", cx: "5", cy: "12", r: "1" },
  ],
  logout: [
    { t: "p", d: "m16 17 5-5-5-5" },
    { t: "p", d: "M21 12H9" },
    { t: "p", d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" },
  ],
  chevron: [{ t: "p", d: "m9 18 6-6-6-6" }],
};

function Dessin({
  nom,
  className,
}: {
  nom: CleIcone | "ellipsis" | "logout" | "chevron";
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {ICONES[nom].map((forme, index) => {
        if (forme.t === "p") return <path key={index} d={forme.d} />;
        if (forme.t === "c") {
          return <circle key={index} cx={forme.cx} cy={forme.cy} r={forme.r} />;
        }
        return (
          <rect
            key={index}
            x={forme.x}
            y={forme.y}
            width={forme.w}
            height={forme.h}
            rx={forme.rx}
            ry={forme.rx}
          />
        );
      })}
    </svg>
  );
}

export function IconeOnglet({
  cle,
  className,
}: {
  cle: CleIcone;
  className?: string;
}) {
  return <Dessin nom={cle} className={className} />;
}

export function IconeEllipsis({ className }: { className?: string }) {
  return <Dessin nom="ellipsis" className={className} />;
}

export function IconeLogout({ className }: { className?: string }) {
  return <Dessin nom="logout" className={className} />;
}

export function IconeChevron({ className }: { className?: string }) {
  return <Dessin nom="chevron" className={className} />;
}
