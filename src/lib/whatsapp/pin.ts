function uneLigne(valeur: string): string {
  return valeur.replace(/[\r\n]+/g, " ").trim();
}

export function textePinProvisoire(params: {
  prenom: string;
  pin: string;
  nomAssociation?: string;
}): string {
  const association = uneLigne(params.nomAssociation ?? "") || "APSBEC";
  const prenom = uneLigne(params.prenom) || "membre";
  return [
    `*${association} — Code provisoire*`,
    `Bonjour ${prenom},`,
    `Votre code de connexion est *${params.pin}*.`,
    "Il remplace l'ancien code.",
    "Connectez-vous, puis changez-le dès que possible.",
  ].join("\n");
}
