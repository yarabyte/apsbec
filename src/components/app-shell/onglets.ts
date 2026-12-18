export type CleIcone =
  | "accueil"
  | "membres"
  | "encaisser"
  | "caisse"
  | "listes"
  | "depenses"
  | "reglages"
  | "situation"
  | "recus"
  | "exceptionnelles"
  | "mesures";

export type Onglet = {
  cle: CleIcone;
  libelle: string;
  href: string;
};

export const TOUS_LES_ONGLETS: readonly Onglet[] = [
  { cle: "accueil", libelle: "Accueil", href: "/accueil" },
  { cle: "membres", libelle: "Membres", href: "/membres" },
  { cle: "encaisser", libelle: "Encaisser", href: "/encaisser" },
  { cle: "caisse", libelle: "Caisse", href: "/caisse" },
  { cle: "listes", libelle: "Listes", href: "/listes" },
  { cle: "depenses", libelle: "Dépenses à valider", href: "/depenses" },
  { cle: "reglages", libelle: "Réglages", href: "/reglages" },
  { cle: "situation", libelle: "Ma situation", href: "/ma-situation" },
  { cle: "recus", libelle: "Mes reçus", href: "/mes-recus" },
  { cle: "exceptionnelles", libelle: "Exceptionnelles", href: "/exceptionnelles" },
  { cle: "mesures", libelle: "Mesures", href: "/mesures" },
];

export const MAXIMUM_ONGLETS = 5;

export function estOngletActif(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function repartirOnglets(onglets: readonly Onglet[]): {
  visibles: Onglet[];
  surplus: Onglet[];
} {
  if (onglets.length <= MAXIMUM_ONGLETS) {
    return { visibles: [...onglets], surplus: [] };
  }

  return {
    visibles: onglets.slice(0, MAXIMUM_ONGLETS - 1),
    surplus: onglets.slice(MAXIMUM_ONGLETS - 1),
  };
}

export function titreDePage(pathname: string, onglets: readonly Onglet[]): string {
  if (pathname === "/membres/demandes") {
    return "Demandes";
  }
  if (pathname === "/ma-situation/pin") {
    return "Code PIN";
  }
  if (pathname.startsWith("/mes-recus/") && pathname !== "/mes-recus") {
    return "Reçu";
  }
  if (pathname === "/caisse/nouvelle") {
    return "Nouvelle dépense";
  }
  if (pathname === "/exceptionnelles/nouvelle") {
    return "Nouvelle cotisation";
  }
  if (pathname === "/reglages/journal") {
    return "Journal";
  }
  if (pathname === "/reglages/tarifs") {
    return "Tarifs";
  }
  if (pathname === "/reglages/paiement") {
    return "Paiement";
  }
  if (pathname === "/reglages/caisse") {
    return "Caisse";
  }
  if (pathname === "/reglages/inscription") {
    return "Lien d’inscription";
  }
  if (pathname === "/reglages/categories") {
    return "Catégories";
  }
  if (pathname === "/reglages/bureau") {
    return "Comptes du bureau";
  }

  const connus = [...onglets, ...TOUS_LES_ONGLETS];
  const exact = connus.find((onglet) => onglet.href === pathname);
  if (exact) {
    return exact.libelle;
  }

  const prefixe = connus.find(
    (onglet) => onglet.href !== "/" && estOngletActif(pathname, onglet.href),
  );
  return prefixe?.libelle ?? "APSBEC";
}
