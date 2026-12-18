import { randomInt } from "node:crypto";

import { hash, verify } from "@node-rs/argon2";
import { Role } from "@prisma/client";

/** Hash réel d'un secret inutilisé, pour égaliser le temps quand le numéro est inconnu. */
const HASH_FICTIF =
  "$argon2id$v=19$m=19456,t=2,p=1$anNgVVA6xubuCJnYWNHSMg$c4MSiXjRYWjUb7lxtkaYmHZa9H/ViPBVAmMjvCWF85c";

const ROLES_PIN_SIX: ReadonlySet<Role> = new Set([
  Role.ADMIN,
  Role.TRESORIER,
  Role.PRESIDENT,
]);

export function exigePinSix(roles: readonly Role[]): boolean {
  return roles.some((role) => ROLES_PIN_SIX.has(role));
}

export function pinEstValide(pin: string, roles: readonly Role[]): boolean {
  return (exigePinSix(roles) ? /^\d{6}$/ : /^\d{4,6}$/).test(pin);
}

export async function hacherPin(pin: string): Promise<string> {
  const empreinte = await hash(pin);
  if (!empreinte.startsWith("$argon2id$")) {
    throw new Error("Le hachage du PIN doit utiliser argon2id.");
  }
  return empreinte;
}

export async function verifierPin(pinHash: string, pin: string): Promise<boolean> {
  try {
    return await verify(pinHash, pin);
  } catch {
    return false;
  }
}

export async function verifierPinInconnu(pin: string): Promise<void> {
  await verifierPin(HASH_FICTIF, pin);
}

/** Code provisoire de 6 chiffres, y compris ceux qui commencent par zéro. */
export function genererPinProvisoire(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}
