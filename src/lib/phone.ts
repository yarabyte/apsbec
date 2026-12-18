const INVALIDE = "Numéro de téléphone invalide.";

function compacter(input: string): string {
  return input.trim().replace(/[\s\u00A0\u202F.\-()]/g, "");
}

export function normalizePhone(input: string): string {
  const compact = compacter(input);

  if (!/^\+?\d+$/.test(compact)) {
    throw new Error(INVALIDE);
  }

  let chiffres = compact;
  if (chiffres.startsWith("+")) {
    chiffres = chiffres.slice(1);
  } else if (chiffres.startsWith("00")) {
    chiffres = chiffres.slice(2);
  }

  let national = chiffres;
  if (chiffres.length === 12 && chiffres.startsWith("237")) {
    national = chiffres.slice(3);
  } else if (chiffres.length !== 9) {
    throw new Error(INVALIDE);
  }

  if (!/^\d{9}$/.test(national)) {
    throw new Error(INVALIDE);
  }

  return `+237${national}`;
}

export function formatPhone(input: string): string {
  const national = normalizePhone(input).slice(4);
  return `+237 ${national.slice(0, 3)} ${national.slice(3, 5)} ${national.slice(5, 7)} ${national.slice(7, 9)}`;
}

export function lienAppel(telephone: string): string {
  return `tel:${normalizePhone(telephone)}`;
}

export function lienWhatsApp(telephone: string): string {
  return `https://wa.me/${normalizePhone(telephone).slice(1)}`;
}
