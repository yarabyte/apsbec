import { cookies, headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { Role, type Prisma } from "@prisma/client";
import { cache } from "react";

import { COOKIE_SESSION } from "@/lib/auth/constantes";
import { cookieDoitEtreSecure, optionsCookie } from "@/lib/auth/cookie";
import { creerJeton, hasherJeton } from "@/lib/auth/jeton";
import { dureeSessionMs } from "@/lib/auth/roles";
import { prisma } from "@/lib/db";

const selectionMembre = {
  id: true,
  nom: true,
  prenom: true,
  telephone: true,
  roles: true,
  statut: true,
  pinAChanger: true,
} satisfies Prisma.MembreSelect;

export type MembreSession = Prisma.MembreGetPayload<{
  select: typeof selectionMembre;
}>;

export type SessionCourante = {
  id: string;
  expireLe: Date;
  membre: MembreSession;
};

async function lireSession(): Promise<SessionCourante | null> {
  const magasin = await cookies();
  const jeton = magasin.get(COOKIE_SESSION)?.value;
  if (!jeton) {
    return null;
  }

  const id = hasherJeton(jeton);
  const session = await prisma.session.findUnique({
    where: { id },
    include: { membre: { select: selectionMembre } },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.deleteMany({ where: { id } });
    return null;
  }

  return {
    id: session.id,
    expireLe: session.expiresAt,
    membre: session.membre,
  };
}

export const getSession = cache(lireSession);

export async function requireSession(): Promise<SessionCourante> {
  const session = await getSession();
  if (!session) {
    redirect("/connexion");
  }
  return session;
}

export async function requireRole(
  ...roles: Role[]
): Promise<SessionCourante> {
  const session = await requireSession();
  const autorise = session.membre.roles.some((role) => roles.includes(role));
  if (!autorise) {
    forbidden();
  }
  return session;
}

export async function enregistrerSession(
  tx: Prisma.TransactionClient,
  membreId: string,
  roles: readonly Role[],
  maintenant: Date,
): Promise<{ jeton: string; dureeMs: number }> {
  const jeton = creerJeton();
  const dureeMs = dureeSessionMs(roles);

  await tx.session.deleteMany({
    where: { membreId, expiresAt: { lte: maintenant } },
  });
  await tx.session.create({
    data: {
      id: hasherJeton(jeton),
      membreId,
      expiresAt: new Date(maintenant.getTime() + dureeMs),
    },
  });

  return { jeton, dureeMs };
}

async function optionsSelonRequete(dureeMs: number) {
  const entetes = await headers();
  const secure = cookieDoitEtreSecure(
    entetes.get("x-forwarded-proto"),
    process.env.NODE_ENV === "production",
  );
  return optionsCookie(dureeMs, secure);
}

export async function poserCookieSession(
  jeton: string,
  dureeMs: number,
): Promise<void> {
  const magasin = await cookies();
  magasin.set(COOKIE_SESSION, jeton, await optionsSelonRequete(dureeMs));
}

export async function logout(): Promise<void> {
  const magasin = await cookies();
  const jeton = magasin.get(COOKIE_SESSION)?.value;

  if (jeton) {
    const id = hasherJeton(jeton);
    await prisma.$transaction(async (tx) => {
      await tx.session.deleteMany({ where: { id } });
    });
  }

  magasin.set(COOKIE_SESSION, "", {
    ...(await optionsSelonRequete(0)),
    maxAge: 0,
  });
}
