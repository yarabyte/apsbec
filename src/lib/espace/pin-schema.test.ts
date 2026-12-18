import { describe, expect, it } from "vitest";

import { creerSchemaChangementPin } from "@/lib/espace/pin-schema";

describe("schéma de changement de PIN", () => {
  const membre = creerSchemaChangementPin(false);
  const bureau = creerSchemaChangementPin(true);

  it("accepte un nouveau code de 4 à 6 chiffres, confirmé", () => {
    expect(
      membre.safeParse({
        ancien: "1357",
        nouveau: "2468",
        confirmation: "2468",
      }).success,
    ).toBe(true);
  });

  it("refuse une confirmation différente ou le même code", () => {
    expect(
      membre.safeParse({
        ancien: "1357",
        nouveau: "2468",
        confirmation: "9999",
      }).success,
    ).toBe(false);
    expect(
      membre.safeParse({
        ancien: "1357",
        nouveau: "1357",
        confirmation: "1357",
      }).success,
    ).toBe(false);
  });

  it("exige 6 chiffres pour un compte du bureau sensible", () => {
    expect(
      bureau.safeParse({
        ancien: "1357",
        nouveau: "2468",
        confirmation: "2468",
      }).success,
    ).toBe(false);
    expect(
      bureau.safeParse({
        ancien: "1357",
        nouveau: "246801",
        confirmation: "246801",
      }).success,
    ).toBe(true);
  });
});
