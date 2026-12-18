import { describe, expect, it } from "vitest";

import { formatFCFA } from "@/lib/money";

import {
  MESSAGE_CLOTUREE,
  MESSAGE_DEJA_PAYE,
  MESSAGE_HORS_PARTICIPATION,
  evaluerVersement,
  largeurBarre,
  libelleCollecte,
  libelleVerse,
  montantAttendu,
  pourcentCollecte,
  resteDu,
  statutParticipant,
} from "./calcul";

const ESPACE = "\u00A0";

describe("cotisation exceptionnelle", () => {
  it("attend 30 000 pour une tenue à 10 000 et 3 membres", () => {
    expect(
      montantAttendu({
        type: "FIXE_CHOISIS",
        montant: 10_000,
        objectif: null,
        nombreParticipants: 3,
      }),
    ).toBe(30_000);
    expect(pourcentCollecte(5_000, 30_000)).toBe(17);
    expect(pourcentCollecte(450_000, 800_000)).toBe(56);
    expect(largeurBarre(120)).toBe(100);
    expect(libelleCollecte(5_000, 30_000)).toBe(
      `5${ESPACE}000 / 30${ESPACE}000${ESPACE}FCFA`,
    );
  });

  it("laisse l'attendu vide pour une collecte libre sans objectif", () => {
    expect(
      montantAttendu({
        type: "LIBRE",
        montant: null,
        objectif: null,
        nombreParticipants: 2,
      }),
    ).toBeNull();
    expect(pourcentCollecte(5_000, null)).toBeNull();
    expect(libelleCollecte(5_000, null)).toBe(formatFCFA(5_000));
  });

  it("classe payé, partiel et rien, et refuse le dépassement", () => {
    expect(statutParticipant(0, 10_000)).toBe("rien");
    expect(statutParticipant(5_000, 10_000)).toBe("partiel");
    expect(statutParticipant(10_000, 10_000)).toBe("paye");
    expect(statutParticipant(5_000, null)).toBe("paye");
    expect(libelleVerse(5_000, 10_000)).toBe(
      `5${ESPACE}000 / 10${ESPACE}000${ESPACE}FCFA`,
    );
    expect(resteDu(10_000, 5_000)).toBe(5_000);
    expect(resteDu(null, 5_000)).toBeNull();

    const partiel = evaluerVersement({
      cloturee: false,
      participant: true,
      type: "FIXE_CHOISIS",
      montant: 10_000,
      dejaVerse: 5_000,
      nouveau: 5_000,
    });
    expect(partiel).toEqual({ ok: true, verse: 10_000, montantFixe: 10_000 });

    const trop = evaluerVersement({
      cloturee: false,
      participant: true,
      type: "FIXE_CHOISIS",
      montant: 10_000,
      dejaVerse: 5_000,
      nouveau: 6_000,
    });
    expect(trop).toEqual({
      ok: false,
      message: `Ce versement dépasse le reste dû (${formatFCFA(5_000)}).`,
    });

    const solde = evaluerVersement({
      cloturee: false,
      participant: true,
      type: "FIXE_TOUS",
      montant: 10_000,
      dejaVerse: 10_000,
      nouveau: 1,
    });
    expect(solde).toEqual({ ok: false, message: MESSAGE_DEJA_PAYE });
  });

  it("accepte tout montant libre et refuse une cotisation close ou hors liste", () => {
    expect(
      evaluerVersement({
        cloturee: false,
        participant: true,
        type: "LIBRE",
        montant: null,
        dejaVerse: 5_000,
        nouveau: 80_000,
      }),
    ).toEqual({ ok: true, verse: 85_000, montantFixe: null });

    expect(
      evaluerVersement({
        cloturee: true,
        participant: true,
        type: "LIBRE",
        montant: null,
        dejaVerse: 0,
        nouveau: 1_000,
      }).ok,
    ).toBe(false);
    expect(
      evaluerVersement({
        cloturee: true,
        participant: true,
        type: "LIBRE",
        montant: null,
        dejaVerse: 0,
        nouveau: 1_000,
      }),
    ).toMatchObject({ message: MESSAGE_CLOTUREE });
    expect(
      evaluerVersement({
        cloturee: false,
        participant: false,
        type: "FIXE_CHOISIS",
        montant: 10_000,
        dejaVerse: 0,
        nouveau: 1_000,
      }),
    ).toMatchObject({ message: MESSAGE_HORS_PARTICIPATION });
  });
});
