// Import de la page « La Voie » (scripts/sources/branco.mjs) : structure et liens.
// Ne tourne que si data/branco.json a été produit.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const file = new URL("../data/branco.json", import.meta.url);
const data = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
const chapters = data ? data.parts.flatMap((p: any) => p.chapters) : [];
const measures = chapters.flatMap((c: any) => c.sections.flatMap((s: any) => s.measures));

describe.skipIf(!data)("programme Branco (La Voie)", () => {
  it("3 parties, 24 chapitres, 845 mesures", () => {
    expect(data.stats).toMatchObject({ parts: 3, chapters: 24, measures: 845 });
  });
  it("chaque mesure pointe vers son ancre, dans le chapitre de la page officielle", () => {
    for (const c of chapters) {
      expect(c.url).toMatch(/^https:\/\/ruches\.org\/le-projet#sec-[a-z]+$/);
      const sec = c.url.split("#sec-")[1];
      for (const s of c.sections) for (const m of s.measures) expect(m.url).toMatch(new RegExp(`#m-${sec}-\\d+-\\d+$`));
    }
  });
  it("texte à l'identique, sans le losange décoratif", () => {
    const byUrl = new Map(measures.map((m: any) => [m.url.split("#")[1], m.text]));
    expect(byUrl.get("m-democratie-0-0")).toBe("Création d’un RIC en toutes matières.");
    expect(byUrl.get("m-economie-4-10")).toBe("Déconcentration du SMIC, avec rehaussement du seuil minimal national à 1500 euros net.");
    for (const m of measures) expect(m.text).not.toMatch(/^◆/);
  });
});
