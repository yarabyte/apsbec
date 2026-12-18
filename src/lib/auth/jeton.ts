import { createHash, randomBytes } from "node:crypto";

export function creerJeton(): string {
  return randomBytes(32).toString("base64url");
}

export function hasherJeton(jeton: string): string {
  return createHash("sha256").update(jeton).digest("hex");
}
