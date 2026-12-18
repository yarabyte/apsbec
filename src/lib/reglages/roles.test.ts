import { describe, expect, it } from "vitest";

import {
  pinAChangerApresAttribution,
  retraitDernierAdminInterdit,
  rolesApresAttribution,
} from "@/lib/reglages/roles";

describe("rôles du bureau", () => {
  it("ajoute ou retire un rôle sans toucher aux autres", () => {
    expect(rolesApresAttribution(["MEMBRE"], "TRESORIER", true)).toEqual([
      "TRESORIER",
      "MEMBRE",
    ]);
    expect(
      rolesApresAttribution(["ADMIN", "TRESORIER", "MEMBRE"], "TRESORIER", false),
    ).toEqual(["ADMIN", "MEMBRE"]);
  });

  it("exige un nouveau PIN si le code fait moins de 6 chiffres", () => {
    expect(
      pinAChangerApresAttribution(["MEMBRE"], ["TRESORIER", "MEMBRE"], 4, false),
    ).toBe(true);
    expect(
      pinAChangerApresAttribution(["MEMBRE"], ["TRESORIER", "MEMBRE"], null, false),
    ).toBe(true);
    expect(
      pinAChangerApresAttribution(["MEMBRE"], ["ADMIN", "MEMBRE"], 6, false),
    ).toBe(false);
    expect(
      pinAChangerApresAttribution(["MEMBRE"], ["BUREAU", "MEMBRE"], 4, false),
    ).toBe(false);
    expect(
      pinAChangerApresAttribution(["MEMBRE"], ["COACH", "MEMBRE"], 4, false),
    ).toBe(false);
  });

  it("place Coach avant Membre dans l'ordre des rôles", () => {
    expect(rolesApresAttribution(["MEMBRE"], "COACH", true)).toEqual([
      "COACH",
      "MEMBRE",
    ]);
  });

  it("relâche l'obligation quand le compte n'a plus de rôle sensible", () => {
    expect(
      pinAChangerApresAttribution(
        ["TRESORIER", "MEMBRE"],
        ["MEMBRE"],
        4,
        true,
      ),
    ).toBe(false);
    expect(
      pinAChangerApresAttribution(
        ["ADMIN", "MEMBRE"],
        ["ADMIN", "BUREAU", "MEMBRE"],
        6,
        true,
      ),
    ).toBe(true);
  });

  it("interdit de retirer le dernier administrateur", () => {
    expect(retraitDernierAdminInterdit("ADMIN", false, true, 1)).toBe(true);
    expect(retraitDernierAdminInterdit("ADMIN", false, true, 2)).toBe(false);
    expect(retraitDernierAdminInterdit("ADMIN", true, true, 1)).toBe(false);
    expect(retraitDernierAdminInterdit("TRESORIER", false, true, 1)).toBe(false);
  });
});
