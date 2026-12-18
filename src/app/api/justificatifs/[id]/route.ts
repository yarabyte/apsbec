import { NextResponse } from "next/server";

import { ROLES_BUREAU } from "@/lib/auth/roles";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { lireJustificatif } from "@/server/stockage-justificatif";

export const dynamic = "force-dynamic";

const IDENTIFIANT = /^[A-Za-z0-9_-]{8,64}$/;

export async function GET(
  _request: Request,
  contexte: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return new NextResponse("Connexion requise.", { status: 401 });
  }

  const autorise = ROLES_BUREAU.some((role) =>
    session.membre.roles.includes(role),
  );
  if (!autorise) {
    return new NextResponse("Accès refusé.", { status: 403 });
  }

  const { id } = await contexte.params;
  if (!IDENTIFIANT.test(id)) {
    return new NextResponse("Introuvable.", { status: 404 });
  }

  const depense = await prisma.depense.findUnique({
    where: { id },
    select: { justificatif: true },
  });
  if (!depense?.justificatif) {
    return new NextResponse("Introuvable.", { status: 404 });
  }

  try {
    const contenu = await lireJustificatif(depense.justificatif);
    return new NextResponse(new Uint8Array(contenu), {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(contenu.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Introuvable.", { status: 404 });
  }
}
