import { nomAffiche } from "@/lib/membres/liste";
import { lienWhatsApp } from "@/lib/whatsapp/recu";

export function messageReglement(nom: string, prenom: string): string {
  return `Bonjour, je souhaite régler mes cotisations. ${nomAffiche(nom, prenom)}`;
}

export function lienReglement(
  telephone: string | null | undefined,
  nom: string,
  prenom: string,
): string | null {
  if (!telephone || telephone.trim() === "") return null;
  try {
    return lienWhatsApp(telephone, messageReglement(nom, prenom));
  } catch {
    return null;
  }
}
