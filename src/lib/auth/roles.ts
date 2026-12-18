import { Role } from "@prisma/client";

import {
  TOUS_LES_ONGLETS,
  type Onglet,
} from "@/components/app-shell/onglets";
import { DUREE_BUREAU_MS, DUREE_MEMBRE_MS } from "@/lib/auth/constantes";

export const ROLES_BUREAU = [
  Role.ADMIN,
  Role.TRESORIER,
  Role.PRESIDENT,
  Role.BUREAU,
] as const;

export const ROLES_VOIR_MEMBRES = [...ROLES_BUREAU, Role.COACH] as const;

const ROLES_PAR_HREF: Record<string, readonly Role[]> = {
  "/accueil": ROLES_BUREAU,
  "/membres": ROLES_VOIR_MEMBRES,
  "/encaisser": [Role.TRESORIER],
  "/caisse": [Role.TRESORIER],
  "/listes": ROLES_BUREAU,
  "/depenses": [Role.PRESIDENT],
  "/reglages": [Role.ADMIN],
  "/ma-situation": [Role.MEMBRE],
  "/mes-recus": [Role.MEMBRE],
  "/exceptionnelles": [Role.TRESORIER, Role.ADMIN, Role.MEMBRE],
  "/mesures": [Role.MEMBRE],
};

export function peutGererExceptionnelles(roles: readonly Role[]): boolean {
  return roles.includes(Role.TRESORIER) || roles.includes(Role.ADMIN);
}

export function aRoleBureau(roles: readonly Role[]): boolean {
  return ROLES_BUREAU.some((role) => roles.includes(role));
}

export function aRoleCoach(roles: readonly Role[]): boolean {
  return roles.includes(Role.COACH);
}

export function peutConsulterJournal(roles: readonly Role[]): boolean {
  return roles.includes(Role.ADMIN) || roles.includes(Role.PRESIDENT);
}

export function destinationApresConnexion(
  roles: readonly Role[],
  pinAChanger = false,
): string {
  if (pinAChanger) return "/ma-situation/pin";
  if (aRoleBureau(roles)) return "/accueil";
  if (aRoleCoach(roles)) return "/membres";
  return "/ma-situation";
}

export function dureeSessionMs(roles: readonly Role[]): number {
  const uniquementMembre =
    roles.length > 0 && roles.every((role) => role === Role.MEMBRE);
  return uniquementMembre ? DUREE_MEMBRE_MS : DUREE_BUREAU_MS;
}

export function ongletsPourRoles(roles: readonly Role[]): Onglet[] {
  const ensemble = new Set(roles);
  return TOUS_LES_ONGLETS.filter((onglet) =>
    (ROLES_PAR_HREF[onglet.href] ?? []).some((role) => ensemble.has(role)),
  );
}
