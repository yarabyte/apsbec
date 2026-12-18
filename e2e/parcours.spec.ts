import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

import { PRESIDENT, TRESORIER } from "./comptes";

test.describe.configure({ mode: "serial" });

async function connecter(page: Page, telephone: string, pin: string) {
  await page.goto("/connexion");
  await page.getByLabel("Numéro WhatsApp").fill(telephone);
  await page.getByLabel("Code PIN").fill(pin);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

async function deconnecter(page: Page) {
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await page.waitForURL("**/connexion");
}

async function lireSolde(page: Page): Promise<number> {
  await page.goto("/caisse");
  const section = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Solde de caisse", exact: true }),
  });
  const texte = (await section.locator("p").first().innerText()).trim();
  const valeur = Number(texte.replace(/\D/g, ""));
  return texte.startsWith("-") ? -valeur : valeur;
}

test("inscription, validation du trésorier, puis connexion du membre", async ({
  page,
}) => {
  const suffixe = Math.floor(Math.random() * 9000 + 1000).toString();
  const national = `6${suffixe}${Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0")}`.slice(0, 9);
  const telephone = `+237${national}`;
  const nom = `E2e${suffixe}`;
  const prenom = "Nola";
  const affiche = `E2E${suffixe} Nola`;

  await page.goto("/inscription");
  await page.getByLabel("Nom", { exact: true }).fill(nom);
  await page.getByLabel("Prénom").fill(prenom);
  await page.getByLabel("Numéro WhatsApp").fill(telephone);
  await page.getByLabel("Jour").selectOption("15");
  await page.getByLabel("Mois").selectOption("6");
  await page.getByLabel("Année").selectOption("1992");
  await page.getByLabel("Code PIN").fill("4826");
  await page.getByLabel("Confirmation du code").fill("4826");
  await page.getByRole("checkbox", { name: /gestion de l'APSBEC/ }).check();
  await page.getByRole("button", { name: "Envoyer la demande" }).click();
  await expect(
    page.getByText("Demande envoyée. Le trésorier va la valider."),
  ).toBeVisible();

  await connecter(page, TRESORIER.telephone, TRESORIER.pin);
  await page.goto("/membres/demandes");
  const carte = page.locator("article").filter({ hasText: affiche });
  await carte.getByRole("button", { name: "Valider" }).click();
  const tiroir = page.locator("[data-slot=drawer-content]");
  await expect(
    tiroir.getByRole("heading", { name: "Valider l'inscription" }),
  ).toBeVisible();
  await tiroir.getByRole("button", { name: "Valider" }).click();
  await expect(carte).toHaveCount(0);

  await deconnecter(page);
  await connecter(page, telephone, "4826");
  await expect(
    page.getByRole("heading", { name: "Ma situation", exact: true }),
  ).toBeVisible();
});

test("encaissement du cas A et reçu attendu", async ({ page }) => {
  await connecter(page, TRESORIER.telephone, TRESORIER.pin);
  await page.goto("/encaisser");
  await expect(page.locator("#date-versement")).toHaveValue("2027-03-05");
  await page.getByLabel("Rechercher un membre").fill("E2ECASA");
  await page.getByRole("button", { name: /E2ECASA Paul/ }).click();
  await page.getByRole("button", { name: /^10\s000$/ }).click();
  await page.getByRole("button", { name: /Encaisser 10\s000/ }).click();
  await page.waitForURL(/\/encaisser\/recu\//);
  const recu = page.locator("pre");
  await expect(recu).toContainText(/Inscription 2027 : 5\s000/);
  await expect(recu).toContainText(/Janvier 2027 : 2\s000/);
  await expect(recu).toContainText(/Février 2027 : 2\s000/);
  await expect(recu).toContainText(/Mars 2027 : 1\s000/);
  await expect(recu).toContainText(/reste 1\s000 avant le 10\/03/);
  await expect(recu).toContainText("Situation : ✅ à jour");
});

test("dépense saisie, validée par le président, solde mis à jour", async ({
  page,
}) => {
  const motif = `Ballons e2e ${Date.now()}`;
  const dossier = await mkdtemp(path.join(tmpdir(), "apsbec-"));
  const photo = path.join(dossier, "justificatif.jpg");
  await sharp({
    create: {
      width: 48,
      height: 48,
      channels: 3,
      background: { r: 40, g: 140, b: 40 },
    },
  })
    .jpeg()
    .toFile(photo);

  try {
    await connecter(page, TRESORIER.telephone, TRESORIER.pin);
    const avant = await lireSolde(page);
    await page.getByRole("link", { name: "Nouvelle dépense" }).click();
    await page.getByRole("button", { name: /^2\s000$/ }).click();
    await page.getByLabel("Motif").fill(motif);
    await page.locator("#justificatif").setInputFiles(photo);
    await expect(page.getByText(/Photo prête/)).toBeVisible();
    await page.getByRole("button", { name: /Enregistrer 2\s000/ }).click();
    await page.waitForURL("**/caisse");

    await deconnecter(page);
    await connecter(page, PRESIDENT.telephone, PRESIDENT.pin);
    await page.goto("/depenses");
    const carte = page.locator("article").filter({ hasText: motif });
    await carte.getByRole("button", { name: "Valider" }).click();
    const tiroir = page.locator("[data-slot=drawer-content]");
    await expect(
      tiroir.getByRole("heading", { name: "Valider cette dépense" }),
    ).toBeVisible();
    await tiroir.getByRole("button", { name: "Valider" }).click();
    await expect(page.getByText(motif)).toHaveCount(0);

    await deconnecter(page);
    await connecter(page, TRESORIER.telephone, TRESORIER.pin);
    expect(await lireSolde(page)).toBe(avant - 2_000);
  } finally {
    await rm(dossier, { recursive: true, force: true });
  }
});
