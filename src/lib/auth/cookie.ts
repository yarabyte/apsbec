export function optionsCookie(dureeMs: number, secure = true) {
  return {
    httpOnly: true as const,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.floor(dureeMs / 1000),
  };
}

/**
 * Un cookie Secure est ignoré par le navigateur sur une page HTTP.
 * En local (téléphone sur le réseau, Safari) la connexion resterait alors
 * sur la page, sans message. On ne le marque Secure que si la requête est en HTTPS.
 */
export function cookieDoitEtreSecure(
  proto: string | null,
  production: boolean,
): boolean {
  const valeur = proto?.split(",")[0]?.trim();
  if (valeur === "https") return true;
  if (valeur === "http") return false;
  return production;
}
