export function lireUrlApplication(): string {
  const valeur = process.env.APP_URL?.trim();
  if (!valeur) return "http://localhost:3000";
  return valeur.replace(/\/+$/, "");
}

export function urlInscription(appUrl: string): string {
  return `${appUrl.trim().replace(/\/+$/, "")}/inscription`;
}

export function messageInvitation(nomAssociation: string, url: string): string {
  return [
    `*${nomAssociation} — Inscription*`,
    "Bonjour, vous êtes invité à rejoindre l'association.",
    "Ouvrez ce lien pour remplir le formulaire :",
    url,
  ].join("\n");
}
