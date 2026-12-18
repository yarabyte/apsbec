import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addDays,
  addMonths,
  firstOfMonth,
  formatDate,
  formatDateHeure,
  moisLabel,
  monthKey,
  parseIsoDate,
  todayDouala,
  toIsoDate,
} from "./dates";

const mars = new Date("2027-03-05T00:00:00.000Z");

afterEach(() => {
  vi.useRealTimers();
  delete process.env.APSBEC_DATE_REF;
});

describe("dates Africa/Douala", () => {
  it("formate une date en JJ/MM/AAAA", () => {
    expect(formatDate(mars)).toBe("05/03/2027");
  });

  it("formate l'heure de Douala", () => {
    expect(formatDateHeure(new Date("2027-03-05T10:30:00.000Z"))).toBe(
      "05/03/2027 11:30",
    );
  });

  it("donne la clé et le libellé du mois", () => {
    expect(monthKey(mars)).toBe("2027-03");
    expect(moisLabel(mars)).toBe("Mars 2027");
    expect(moisLabel(new Date("2027-08-01T00:00:00.000Z"))).toBe("Août 2027");
  });

  it("ramène au premier du mois civil de Douala", () => {
    expect(firstOfMonth(mars).toISOString()).toBe("2027-03-01T00:00:00.000Z");
    expect(firstOfMonth(firstOfMonth(mars)).toISOString()).toBe(
      "2027-03-01T00:00:00.000Z",
    );
  });

  it("utilise le jour de Douala quand l'instant UTC est encore la veille", () => {
    const veilleUtc = new Date("2027-03-31T23:30:00.000Z");
    expect(formatDate(veilleUtc)).toBe("01/04/2027");
    expect(monthKey(veilleUtc)).toBe("2027-04");
    expect(moisLabel(veilleUtc)).toBe("Avril 2027");
    expect(firstOfMonth(veilleUtc).toISOString()).toBe(
      "2027-04-01T00:00:00.000Z",
    );
  });

  it("ajoute des mois et borne le jour", () => {
    expect(formatDate(addMonths(mars, 1))).toBe("05/04/2027");
    expect(monthKey(addMonths(new Date("2027-12-15T00:00:00.000Z"), 1))).toBe(
      "2028-01",
    );
    expect(formatDate(addMonths(new Date("2027-01-31T00:00:00.000Z"), 1))).toBe(
      "28/02/2027",
    );
    expect(formatDate(addMonths(new Date("2028-01-31T00:00:00.000Z"), 1))).toBe(
      "29/02/2028",
    );
    expect(formatDate(addMonths(new Date("2028-02-29T00:00:00.000Z"), 12))).toBe(
      "28/02/2029",
    );
    expect(monthKey(addMonths(new Date("2027-01-15T00:00:00.000Z"), -1))).toBe(
      "2026-12",
    );
  });

  it("donne aujourd'hui à Douala, à minuit UTC", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-03-05T23:30:00.000Z"));
    expect(todayDouala().toISOString()).toBe("2027-03-06T00:00:00.000Z");
    expect(formatDate(todayDouala())).toBe("06/03/2027");

    vi.setSystemTime(new Date("2027-03-05T22:30:00.000Z"));
    expect(formatDate(todayDouala())).toBe("05/03/2027");
  });

  it("accepte une date de référence forcée pour les parcours de bout en bout", () => {
    process.env.APSBEC_DATE_REF = "2027-03-05";
    expect(toIsoDate(todayDouala())).toBe("2027-03-05");
  });

  it("refuse une date ou un décalage invalide", () => {
    expect(() => formatDate(new Date("pas une date"))).toThrow(/invalide/i);
    expect(() => addMonths(mars, 1.5)).toThrow(/entier/i);
    expect(() => addDays(mars, 1.5)).toThrow(/entier/i);
  });

  it("ajoute des jours civils et refuse un 31 février", () => {
    expect(toIsoDate(mars)).toBe("2027-03-05");
    expect(toIsoDate(addDays(mars, -60))).toBe("2027-01-04");
    expect(formatDate(addDays(mars, 1))).toBe("06/03/2027");
    expect(parseIsoDate("2027-03-05")?.toISOString()).toBe(mars.toISOString());
    expect(parseIsoDate("2027-02-31")).toBeNull();
    expect(parseIsoDate("05/03/2027")).toBeNull();
  });
});
