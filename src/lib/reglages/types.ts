import type { RoleGerable } from "@/lib/reglages/roles";
import type { StatutTarif, TypeTarif } from "@/lib/reglages/tarifs";

export type LigneTarifVue = {
  id: string;
  type: TypeTarif;
  libelleType: string;
  montant: string;
  mois: string;
  statut: StatutTarif;
};

export type CandidatRole = {
  id: string;
  nom: string;
  prenom: string;
  nomAffiche: string;
  telephone: string;
  telephoneAffiche: string;
  roles: RoleGerable[];
};

export type CategorieVue = {
  id: string;
  nom: string;
  actif: boolean;
};
