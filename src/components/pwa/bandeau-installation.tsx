"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

const CLE_REFUS = "apsbec-pwa-install-refuse";

type InviteInstallation = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function dejaInstallee(): boolean {
  if (typeof window === "undefined") return true;
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone =
    "standalone" in navigator &&
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return standalone || iosStandalone;
}

function estIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

function aRefuse(): boolean {
  try {
    return localStorage.getItem(CLE_REFUS) === "1";
  } catch {
    return false;
  }
}

function marquerRefuse(): void {
  try {
    localStorage.setItem(CLE_REFUS, "1");
  } catch {
    // ignore
  }
}

export function BandeauInstallation() {
  const [visible, setVisible] = useState(false);
  const [ios, setIos] = useState(false);
  const [invite, setInvite] = useState<InviteInstallation | null>(null);
  const [tiroirIos, setTiroirIos] = useState(false);

  useEffect(() => {
    if (dejaInstallee() || aRefuse()) return;

    if (estIos()) {
      setIos(true);
      setVisible(true);
      return;
    }

    const surInvite = (event: Event) => {
      event.preventDefault();
      setInvite(event as InviteInstallation);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", surInvite);
    return () => window.removeEventListener("beforeinstallprompt", surInvite);
  }, []);

  function fermer() {
    marquerRefuse();
    setVisible(false);
    setTiroirIos(false);
  }

  async function installerAndroid() {
    if (!invite) return;
    await invite.prompt();
    const choix = await invite.userChoice;
    setInvite(null);
    if (choix.outcome === "accepted") {
      setVisible(false);
    } else {
      fermer();
    }
  }

  if (!visible) return null;

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 px-3">
        <div className="pointer-events-auto mx-auto flex max-w-3xl items-start gap-3 rounded-2xl border border-border bg-card p-3 shadow-lg">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-semibold text-foreground">
              Installer APSBEC sur l’écran d’accueil
            </p>
            <p className="text-xs text-muted-foreground">
              {ios
                ? "Accès rapide comme une application, sans l’App Store."
                : "Ouvrez l’outil en un toucher, hors du navigateur."}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {ios ? (
                <Button
                  type="button"
                  className="min-h-12"
                  onClick={() => setTiroirIos(true)}
                >
                  <Share className="size-4" aria-hidden />
                  Voir comment faire
                </Button>
              ) : (
                <Button
                  type="button"
                  className="min-h-12"
                  onClick={() => void installerAndroid()}
                  disabled={!invite}
                >
                  <Download className="size-4" aria-hidden />
                  Installer l’application
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                className="min-h-12"
                onClick={fermer}
              >
                Plus tard
              </Button>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            aria-label="Fermer"
            onClick={fermer}
          >
            <X className="size-5" aria-hidden />
          </Button>
        </div>
      </div>

      <Drawer open={tiroirIos} onOpenChange={setTiroirIos}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Ajouter APSBEC à l’écran d’accueil</DrawerTitle>
            <DrawerDescription>
              Sur iPhone ou iPad, l’installation se fait depuis Safari.
            </DrawerDescription>
          </DrawerHeader>
          <ol className="space-y-3 px-4 pb-2 text-sm text-foreground">
            <li>
              <span className="font-semibold">1.</span> Touchez le bouton{" "}
              <span className="font-semibold">Partager</span> (carré avec une
              flèche vers le haut) en bas de Safari.
            </li>
            <li>
              <span className="font-semibold">2.</span> Faites défiler et
              choisissez{" "}
              <span className="font-semibold">Sur l’écran d’accueil</span>.
            </li>
            <li>
              <span className="font-semibold">3.</span> Confirmez avec{" "}
              <span className="font-semibold">Ajouter</span>. L’icône APSBEC
              apparaît alors sur votre écran d’accueil.
            </li>
          </ol>
          <DrawerFooter>
            <Button type="button" className="min-h-12 w-full" onClick={fermer}>
              J’ai compris
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
