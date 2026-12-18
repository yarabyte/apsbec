import { NextResponse, type NextRequest } from "next/server";

import { COOKIE_SESSION } from "@/lib/auth/constantes";

const PUBLICS = new Set(["/inscription", "/connexion", "/hors-ligne"]);

function estPublic(pathname: string): boolean {
  return PUBLICS.has(pathname);
}

function estSonde(pathname: string): boolean {
  return pathname === "/api/health";
}

function estStatique(pathname: string): boolean {
  return (
    pathname === "/manifest.webmanifest" ||
    pathname === "/favicon.ico" ||
    pathname === "/logo.svg" ||
    pathname === "/sw.js" ||
    pathname === "/offline.html" ||
    pathname.startsWith("/icons/")
  );
}

function suite(request: NextRequest) {
  const enTetes = new Headers(request.headers);
  enTetes.set("x-pathname", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers: enTetes } });
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (estPublic(pathname) || estStatique(pathname) || estSonde(pathname)) {
    return suite(request);
  }

  const jeton = request.cookies.get(COOKIE_SESSION)?.value;
  if (!jeton) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return suite(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons/|logo.svg|manifest.webmanifest|sw.js|offline.html).*)",
  ],
};
