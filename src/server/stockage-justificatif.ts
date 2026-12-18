import { randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const RELATIF =
  /^justificatifs\/(\d{4})\/([A-Za-z0-9_-]{8,64})\.jpg$/;

export class StockageIndisponible extends Error {
  constructor() {
    super("Le stockage des justificatifs n'est pas configuré.");
    this.name = "StockageIndisponible";
  }
}

export function creerIdentifiant(): string {
  return randomBytes(16).toString("hex");
}

export function cheminRelatifJustificatif(annee: number, id: string): string {
  if (!Number.isInteger(annee) || annee < 2000 || annee > 2100) {
    throw new Error("Année de justificatif invalide.");
  }
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
    throw new Error("Identifiant de justificatif invalide.");
  }
  return `justificatifs/${annee}/${id}.jpg`;
}

export function dossierUpload(): string {
  const dir = process.env.UPLOAD_DIR?.trim();
  if (!dir) throw new StockageIndisponible();
  return path.resolve(dir);
}

export function resoudreJustificatif(base: string, relatif: string): string {
  if (!RELATIF.test(relatif)) {
    throw new Error("Chemin de justificatif invalide.");
  }

  const racine = path.resolve(base);
  const absolu = path.resolve(racine, relatif);
  const reste = path.relative(racine, absolu);
  if (reste.startsWith("..") || path.isAbsolute(reste)) {
    throw new Error("Chemin de justificatif invalide.");
  }
  return absolu;
}

export async function ecrireJustificatif(
  relatif: string,
  contenu: Buffer,
): Promise<void> {
  const absolu = resoudreJustificatif(dossierUpload(), relatif);
  await mkdir(path.dirname(absolu), { recursive: true });
  await writeFile(absolu, contenu, { flag: "wx" });
}

export async function lireJustificatif(relatif: string): Promise<Buffer> {
  return readFile(resoudreJustificatif(dossierUpload(), relatif));
}

export async function supprimerJustificatif(relatif: string): Promise<void> {
  const absolu = resoudreJustificatif(dossierUpload(), relatif);
  await rm(absolu, { force: true });
}
