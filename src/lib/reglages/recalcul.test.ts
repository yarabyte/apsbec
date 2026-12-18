import { describe, expect, it } from "vitest";

import {
  decouperLots,
  dureeLisible,
  texteDureeRecalcul,
} from "@/lib/reglages/recalcul";

describe("recalcul par lots", () => {
  it("découpe en lots de 20", () => {
    const lots = decouperLots(
      Array.from({ length: 45 }, (_, index) => index),
      20,
    );
    expect(lots.map((lot) => lot.length)).toEqual([20, 20, 5]);
    expect(decouperLots([], 20)).toEqual([]);
  });

  it("affiche le temps pris", () => {
    expect(dureeLisible(180)).toBe("180 ms");
    expect(dureeLisible(1000)).toBe("1 s");
    expect(dureeLisible(1400)).toBe("1,4 s");
    expect(texteDureeRecalcul(1, 180)).toBe("Recalcul terminé : 1 membre en 180 ms.");
    expect(texteDureeRecalcul(42, 1400)).toBe(
      "Recalcul terminé : 42 membres en 1,4 s.",
    );
  });
});
