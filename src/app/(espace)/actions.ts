"use server";

import { redirect } from "next/navigation";

import { logout } from "@/lib/auth/session";

export async function deconnecter(): Promise<void> {
  await logout();
  redirect("/connexion");
}
