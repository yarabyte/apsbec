import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Role } from "@prisma/client";

import { DetailCotisation } from "@/components/exceptionnelles/detail-cotisation";
import { requireRole } from "@/lib/auth/session";
import { chargerDetail } from "@/server/exceptionnelles";

export const metadata: Metadata = {
  title: "Cotisation exceptionnelle",
};

export default async function PageDetailCotisation({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireRole(Role.TRESORIER, Role.ADMIN);
  const { id } = await params;
  const detail = await chargerDetail(id);
  if (!detail) notFound();

  return (
    <DetailCotisation
      detail={detail}
      peutEncaisser={session.membre.roles.includes(Role.TRESORIER)}
    />
  );
}
