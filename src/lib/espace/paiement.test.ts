import { describe, expect, it } from "vitest";

import { lienReglement, messageReglement } from "@/lib/espace/paiement";

const MESSAGE = "Bonjour, je souhaite régler mes cotisations. ABENA Paul";

describe("message au trésorier", () => {
  it("préremplit le message avec le nom affiché", () => {
    expect(messageReglement("abena", "paul")).toBe(MESSAGE);
  });

  it("ouvre WhatsApp vers le numéro du trésorier", () => {
    expect(lienReglement(null, "abena", "paul")).toBeNull();
    expect(lienReglement("   ", "abena", "paul")).toBeNull();
    expect(lienReglement("pas-un-numero", "abena", "paul")).toBeNull();
    expect(lienReglement("+237 6 99 11 00 11", "abena", "paul")).toBe(
      `https://wa.me/237699110011?text=${encodeURIComponent(MESSAGE)}`,
    );
  });
});
