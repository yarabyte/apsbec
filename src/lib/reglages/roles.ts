export const ROLES_GERABLES = [
  "ADMIN",
  "TRESORIER",
  "PRESIDENT",
  "BUREAU",
  "COACH",
] as const;

export type RoleGerable = (typeof ROLES_GERABLES)[number];

const ROLES_SENSIBLES = new Set<string>(["ADMIN", "TRESORIER", "PRESIDENT"]);

const ORDRE = [
  "ADMIN",
  "TRESORIER",
  "PRESIDENT",
  "BUREAU",
  "COACH",
  "MEMBRE",
] as const;

export const LIBELLES_ROLE: Record<RoleGerable, string> = {
  ADMIN: "Admin",
  TRESORIER: "Trésorier",
  PRESIDENT: "Président",
  BUREAU: "Bureau",
  COACH: "Coach",
};

export function estRoleGerable(valeur: string): valeur is RoleGerable {
  return (ROLES_GERABLES as readonly string[]).includes(valeur);
}

export function normaliserRoles(roles: readonly string[]): string[] {
  const ensemble = new Set(roles);
  return ORDRE.filter((role) => ensemble.has(role));
}

export function rolesApresAttribution(
  actuels: readonly string[],
  role: string,
  attribuer: boolean,
): string[] {
  const ensemble = new Set(actuels);
  if (attribuer) ensemble.add(role);
  else ensemble.delete(role);
  return normaliserRoles([...ensemble]);
}

export function recoitRoleSensible(
  avant: readonly string[],
  apres: readonly string[],
): boolean {
  return [...ROLES_SENSIBLES].some(
    (role) => apres.includes(role) && !avant.includes(role),
  );
}

export function pinAChangerApresAttribution(
  avant: readonly string[],
  apres: readonly string[],
  pinLongueur: number | null,
  actuel: boolean,
): boolean {
  if (
    recoitRoleSensible(avant, apres) &&
    (pinLongueur === null || pinLongueur < 6)
  ) {
    return true;
  }
  if (!apres.some((role) => ROLES_SENSIBLES.has(role))) return false;
  return actuel;
}

export function retraitDernierAdminInterdit(
  role: string,
  attribuer: boolean,
  avaitLeRole: boolean,
  nombreAdmins: number,
): boolean {
  return role === "ADMIN" && !attribuer && avaitLeRole && nombreAdmins <= 1;
}
