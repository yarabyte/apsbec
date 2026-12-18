import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell/app-shell";
import { ongletsPourRoles } from "@/lib/auth/roles";
import { requireSession } from "@/lib/auth/session";

export default async function LayoutEspace({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();
  const chemin = (await headers()).get("x-pathname");
  if (session.membre.pinAChanger && chemin !== "/ma-situation/pin") {
    redirect("/ma-situation/pin");
  }

  return (
    <AppShell
      onglets={ongletsPourRoles(session.membre.roles)}
      pathname={chemin ?? "/"}
    >
      {children}
    </AppShell>
  );
}
