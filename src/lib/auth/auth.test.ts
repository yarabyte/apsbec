import { Role, StatutMembre } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { repartirOnglets } from "@/components/app-shell/onglets";
import { cookieDoitEtreSecure, optionsCookie } from "@/lib/auth/cookie";
import { evaluerConnexion } from "@/lib/auth/connexion";
import {
  BLOCAGE_MS,
  DUREE_BUREAU_MS,
  DUREE_MEMBRE_MS,
} from "@/lib/auth/constantes";
import { creerJeton, hasherJeton } from "@/lib/auth/jeton";
import { creerLimiteur } from "@/lib/auth/limite-inscription";
import {
  exigePinSix,
  genererPinProvisoire,
  hacherPin,
  pinEstValide,
  verifierPin,
} from "@/lib/auth/pin";
import {
  destinationApresConnexion,
  dureeSessionMs,
  ongletsPourRoles,
} from "@/lib/auth/roles";
import { creerSchemaInscription } from "@/lib/auth/schemas";

const MAINTENANT = new Date("2026-06-15T10:00:00.000Z");

describe("jeton de session", () => {
  it("crée 32 octets et les stocke hachés en SHA-256", () => {
    const jeton = creerJeton();
    expect(Buffer.from(jeton, "base64url")).toHaveLength(32);
    expect(hasherJeton(jeton)).toMatch(/^[a-f0-9]{64}$/);
    expect(hasherJeton(jeton)).toBe(hasherJeton(jeton));
    expect(hasherJeton(jeton)).not.toBe(hasherJeton(creerJeton()));
  });
});

describe("cookie de session", () => {
  it("est httpOnly, secure et SameSite=Lax", () => {
    expect(optionsCookie(DUREE_MEMBRE_MS)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: DUREE_MEMBRE_MS / 1000,
    });
    expect(optionsCookie(DUREE_MEMBRE_MS, false).secure).toBe(false);
  });

  it("n'est Secure que sur HTTPS, sinon le navigateur l'ignore", () => {
    expect(cookieDoitEtreSecure("https", false)).toBe(true);
    expect(cookieDoitEtreSecure("http", true)).toBe(false);
    expect(cookieDoitEtreSecure(null, false)).toBe(false);
    expect(cookieDoitEtreSecure(null, true)).toBe(true);
  });
});

describe("durée et redirection", () => {
  it("donne 30 jours au rôle membre seul, 12 heures sinon", () => {
    expect(dureeSessionMs([Role.MEMBRE])).toBe(DUREE_MEMBRE_MS);
    expect(dureeSessionMs([Role.MEMBRE, Role.ADMIN])).toBe(DUREE_BUREAU_MS);
    expect(dureeSessionMs([Role.TRESORIER])).toBe(DUREE_BUREAU_MS);
    expect(dureeSessionMs([Role.COACH, Role.MEMBRE])).toBe(DUREE_BUREAU_MS);
  });

  it("envoie le bureau vers l'accueil et le coach vers les membres", () => {
    expect(destinationApresConnexion([Role.MEMBRE])).toBe("/ma-situation");
    expect(destinationApresConnexion([Role.ADMIN, Role.MEMBRE])).toBe(
      "/accueil",
    );
    expect(destinationApresConnexion([Role.COACH, Role.MEMBRE])).toBe(
      "/membres",
    );
    expect(destinationApresConnexion([Role.COACH])).toBe("/membres");
    expect(
      destinationApresConnexion([Role.ADMIN, Role.COACH, Role.MEMBRE]),
    ).toBe("/accueil");
    expect(destinationApresConnexion([Role.ADMIN, Role.MEMBRE], true)).toBe(
      "/ma-situation/pin",
    );
    expect(destinationApresConnexion([Role.MEMBRE], true)).toBe(
      "/ma-situation/pin",
    );
  });
});

describe("onglets par rôle", () => {
  it("suit le tableau des rôles", () => {
    expect(ongletsPourRoles([Role.TRESORIER]).map((onglet) => onglet.libelle)).toEqual([
      "Accueil",
      "Membres",
      "Encaisser",
      "Caisse",
      "Listes",
      "Exceptionnelles",
    ]);
    expect(ongletsPourRoles([Role.PRESIDENT]).map((onglet) => onglet.libelle)).toEqual([
      "Accueil",
      "Membres",
      "Listes",
      "Dépenses à valider",
    ]);
    expect(ongletsPourRoles([Role.ADMIN]).map((onglet) => onglet.libelle)).toEqual([
      "Accueil",
      "Membres",
      "Listes",
      "Réglages",
      "Exceptionnelles",
    ]);
    expect(ongletsPourRoles([Role.BUREAU]).map((onglet) => onglet.libelle)).toEqual([
      "Accueil",
      "Membres",
      "Listes",
    ]);
    expect(ongletsPourRoles([Role.COACH]).map((onglet) => onglet.libelle)).toEqual([
      "Membres",
    ]);
    expect(
      ongletsPourRoles([Role.COACH, Role.MEMBRE]).map((onglet) => onglet.libelle),
    ).toEqual([
      "Membres",
      "Ma situation",
      "Mes reçus",
      "Exceptionnelles",
      "Mesures",
    ]);
    expect(ongletsPourRoles([Role.MEMBRE]).map((onglet) => onglet.libelle)).toEqual([
      "Ma situation",
      "Mes reçus",
      "Exceptionnelles",
      "Mesures",
    ]);
  });

  it("limite la barre à 5 et range le surplus dans l'ordre prévu", () => {
    const onglets = ongletsPourRoles([
      Role.ADMIN,
      Role.TRESORIER,
      Role.MEMBRE,
    ]);
    const { visibles, surplus } = repartirOnglets(onglets);

    expect(visibles.map((onglet) => onglet.libelle)).toEqual([
      "Accueil",
      "Membres",
      "Encaisser",
      "Caisse",
    ]);
    expect(surplus.map((onglet) => onglet.libelle)).toEqual([
      "Listes",
      "Réglages",
      "Ma situation",
      "Mes reçus",
      "Exceptionnelles",
      "Mesures",
    ]);
  });
});

describe("PIN", () => {
  it("accepte 4 à 6 chiffres, et 6 pour admin, trésorier ou président", () => {
    expect(exigePinSix([Role.MEMBRE])).toBe(false);
    expect(pinEstValide("1234", [Role.MEMBRE])).toBe(true);
    expect(pinEstValide("123456", [Role.MEMBRE])).toBe(true);
    expect(pinEstValide("123", [Role.MEMBRE])).toBe(false);
    expect(pinEstValide("12345", [Role.ADMIN])).toBe(false);
    expect(pinEstValide("123456", [Role.ADMIN])).toBe(true);
    expect(pinEstValide("123456", [Role.TRESORIER])).toBe(true);
    expect(pinEstValide("123456", [Role.PRESIDENT])).toBe(true);
  });

  it("génère un PIN provisoire de 6 chiffres", () => {
    const pins = new Set<string>();
    for (let index = 0; index < 40; index += 1) {
      const pin = genererPinProvisoire();
      expect(pin).toMatch(/^\d{6}$/);
      expect(pinEstValide(pin, [Role.ADMIN, Role.TRESORIER, Role.PRESIDENT])).toBe(
        true,
      );
      pins.add(pin);
    }
    expect(pins.size).toBeGreaterThan(1);
  });

  it("hache en argon2id", async () => {
    const empreinte = await hacherPin("1234");
    expect(empreinte.startsWith("$argon2id$")).toBe(true);
    expect(await verifierPin(empreinte, "1234")).toBe(true);
    expect(await verifierPin(empreinte, "9999")).toBe(false);
  });
});

describe("échecs de connexion", () => {
  const base = {
    pinCorrect: false,
    statut: StatutMembre.ACTIF,
    echecsConnexion: 0,
    bloqueJusqua: null,
    maintenant: MAINTENANT,
  };

  it("bloque le compte 15 minutes au 5e échec", () => {
    const quatrieme = evaluerConnexion({ ...base, echecsConnexion: 3 });
    expect(quatrieme.type).toBe("identifiants");
    if (quatrieme.type === "identifiants") {
      expect(quatrieme.maj.echecsConnexion).toBe(4);
      expect(quatrieme.maj.bloqueJusqua).toBeNull();
    }

    const cinquieme = evaluerConnexion({ ...base, echecsConnexion: 4 });
    expect(cinquieme.type).toBe("bloque");
    if (cinquieme.type === "bloque") {
      expect(cinquieme.maj?.echecsConnexion).toBe(5);
      expect(cinquieme.maj?.bloqueJusqua?.getTime()).toBe(
        MAINTENANT.getTime() + BLOCAGE_MS,
      );
    }
  });

  it("maintient le blocage même si le code est correct", () => {
    expect(
      evaluerConnexion({
        ...base,
        pinCorrect: true,
        bloqueJusqua: new Date(MAINTENANT.getTime() + 1000),
      }),
    ).toEqual({ type: "bloque" });
  });

  it("recompte les échecs une fois le blocage expiré", () => {
    const decision = evaluerConnexion({
      ...base,
      echecsConnexion: 5,
      bloqueJusqua: new Date(MAINTENANT.getTime() - 1000),
    });
    expect(decision.type).toBe("identifiants");
    if (decision.type === "identifiants") {
      expect(decision.maj.echecsConnexion).toBe(1);
    }
  });

  it("laisse entrer un compte actif ou suspendu", () => {
    expect(
      evaluerConnexion({
        ...base,
        pinCorrect: true,
        statut: StatutMembre.EN_ATTENTE,
      }).type,
    ).toBe("en_attente");
    expect(
      evaluerConnexion({
        ...base,
        pinCorrect: true,
        statut: StatutMembre.REFUSE,
      }).type,
    ).toBe("interdit");
    expect(
      evaluerConnexion({
        ...base,
        pinCorrect: true,
        statut: StatutMembre.DEMISSIONNAIRE,
      }).type,
    ).toBe("interdit");
    expect(
      evaluerConnexion({
        ...base,
        pinCorrect: true,
        statut: StatutMembre.ACTIF,
      }).type,
    ).toBe("autorise");
    expect(
      evaluerConnexion({
        ...base,
        pinCorrect: true,
        statut: StatutMembre.SUSPENDU,
      }).type,
    ).toBe("autorise");
  });
});

describe("limite d'inscription", () => {
  it("autorise 5 envois par heure et par adresse", () => {
    const limiteur = creerLimiteur(60 * 60 * 1000, 5);
    const debut = 1_000_000;

    for (let index = 0; index < 5; index += 1) {
      expect(limiteur.consommer("1.2.3.4", debut + index)).toBe(true);
    }

    expect(limiteur.consommer("1.2.3.4", debut + 10)).toBe(false);
    expect(limiteur.consommer("5.6.7.8", debut + 10)).toBe(true);
    expect(limiteur.consommer("1.2.3.4", debut + 60 * 60 * 1000)).toBe(true);
  });
});

describe("schéma d'inscription", () => {
  const schema = creerSchemaInscription(new Date("2026-06-15T00:00:00.000Z"));
  const valide = {
    nom: "Abena",
    prenom: "Paul",
    telephone: "677 12 34 56",
    jour: "15",
    mois: "3",
    annee: "1990",
    pin: "1234",
    confirmation: "1234",
    consentement: true,
    site: "",
  };

  it("accepte une demande complète", () => {
    expect(schema.safeParse(valide).success).toBe(true);
  });

  it("refuse un code différent, une date impossible ou future", () => {
    expect(schema.safeParse({ ...valide, confirmation: "5678" }).success).toBe(
      false,
    );
    expect(
      schema.safeParse({ ...valide, jour: "31", mois: "2", annee: "1990" })
        .success,
    ).toBe(false);
    expect(
      schema.safeParse({ ...valide, jour: "16", mois: "6", annee: "2026" })
        .success,
    ).toBe(false);
    expect(schema.safeParse({ ...valide, consentement: false }).success).toBe(
      false,
    );
  });
});
