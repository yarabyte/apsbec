import { headers } from "next/headers";

export async function adresseIp(): Promise<string> {
  const entetes = await headers();
  const transmis = entetes.get("x-forwarded-for");
  if (transmis) {
    const premiere = transmis.split(",")[0]?.trim();
    if (premiere) {
      return premiere;
    }
  }

  return entetes.get("x-real-ip")?.trim() || "inconnue";
}
