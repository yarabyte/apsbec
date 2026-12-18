import { redirect } from "next/navigation";

import { destinationApresConnexion } from "@/lib/auth/roles";
import { requireSession } from "@/lib/auth/session";

export default async function PageRacine() {
  const session = await requireSession();
  redirect(destinationApresConnexion(session.membre.roles));
}
