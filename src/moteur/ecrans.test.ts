import { describe, expect, it } from "vitest";
import {
  acquisDepart,
  acquérirGraphèmes,
  contenu,
  graphèmesDeSyllabe,
  graphèmesOuverts,
  mettreAJourEtoile1,
  marquerLecture,
  motsLisiblesAvecGraphème,
  preparerSeanceDuJour,
  revisionsLibres,
  revisionsDeSeance,
  tirerRevisions,
  syllabesLisibles,
} from "./index";

describe("choix moteur utilisés par les écrans", () => {
  it("ne propose que des mots lisibles contenant le graphème demandé", () => {
    const mots = motsLisiblesAvecGraphème(
      [...acquisDepart(), "m"],
      "m",
      "m",
    );

    expect(mots.map(({ mot }) => mot)).toContain("ma");
    expect(mots.every(({ graphèmes }) => graphèmes.includes("m"))).toBe(true);
    expect(mots.some(({ mot }) => mot === "rose")).toBe(false);
  });

  it("garde un graphème composé comme un seul personnage dans ses syllabes", () => {
    expect(graphèmesDeSyllabe("mou", "ou")).toEqual(["m", "ou"]);
    expect(graphèmesDeSyllabe("mou", "m")).toEqual(["m", "ou"]);
  });

  it("rassemble les syllabes de tous les graphèmes appris sans répétition", () => {
    const syllabes = syllabesLisibles([...acquisDepart(), "m", "ou"]);

    expect(syllabes.map(({ syllabe }) => syllabe)).toContain("ma");
    expect(syllabes.map(({ syllabe }) => syllabe)).toContain("ra");
    expect(new Set(syllabes.map(({ syllabe }) => syllabe)).size).toBe(syllabes.length);
    expect(syllabes.find(({ syllabe }) => syllabe === "mou")).toMatchObject({
      graphèmes: ["m", "ou"],
    });
  });

  it("compte les lectures une fois par graphème et ignore les lettres muettes", () => {
    const etats = marquerLecture(
      {},
      ["m", "a", "m", "(t)"],
      "syllabesLues",
    );

    expect(etats.m.syllabesLues).toBe(1);
    expect(etats.a.syllabesLues).toBe(1);
    expect(etats["(t)"]).toBeUndefined();
  });

  it("prépare la révision de séance depuis les graphèmes appris et leurs scores", () => {
    const appris = ["a", "i", "o", "r", "s", "f", "l", "v", "c", "k", "x"];
    const etats = Object.fromEntries(
      appris.map((grapheme, index) => [grapheme, { score: index < 2 ? 0 : 4 }]),
    );

    expect(revisionsDeSeance(appris, etats, () => 0)).toEqual(["v", "a", "i"]);
  });

  it("prépare les trois étapes avec le contenu lisible du graphème du jour", () => {
    const appris = acquisDepart();
    const preparation = preparerSeanceDuJour(
      appris,
      "m",
      acquérirGraphèmes(appris),
      () => 0,
    );

    expect(preparation.revisions).toHaveLength(3);
    expect(preparation.syllabes).toHaveLength(3);
    expect(preparation.mots).toHaveLength(5);
    expect(preparation.mots.every(({ graphèmes }) => graphèmes.includes("m"))).toBe(true);
  });

  it("tire des révisions pondérées sans répétition consécutive ni troisième répétition", () => {
    const appris = ["a", "i", "o", "r", "s"];
    const revisions = tirerRevisions(
      appris,
      { a: { score: 0 }, i: { score: 1 }, o: { score: 2 }, r: { score: 3 }, s: { score: 5 } },
      10,
      () => 0.5,
    );

    expect(revisions).toHaveLength(10);
    expect(revisions.every((grapheme, index) => grapheme !== revisions[index - 1])).toBe(true);
    for (const grapheme of appris) {
      expect(revisions.filter((item) => item === grapheme).length).toBeLessThanOrEqual(2);
    }

    expect(revisionsLibres(appris, {}, () => 0)).toHaveLength(10);
  });

  it("calcule les graphèmes ouverts via les règles du moteur", () => {
    const etats = acquérirGraphèmes(acquisDepart());
    const ouverts = graphèmesOuverts(
      {
        ...etats,
        m: { etoile1: false, etoile2: false, etoile3: false },
      },
      { m: true },
    );
    const premierMonde = contenu.mondes[0]?.graphemes ?? [];

    expect(ouverts).toContain(premierMonde[premierMonde.indexOf("m") + 1]);
  });

  it("ne ternit l'étoile qu'après un échec en révision", () => {
    const reconnue = mettreAJourEtoile1(
      mettreAJourEtoile1({}, "toute seule", "jour-1"),
      "toute seule",
      "jour-2",
    );

    expect(mettreAJourEtoile1(reconnue, "pas trouvé", undefined, "seance").ternie).not.toBe(true);
    expect(mettreAJourEtoile1(reconnue, "pas trouvé", undefined, "revision").ternie).toBe(true);
  });

  it("conserve l'étoile d'un graphème déjà acquis lors d'une réponse avec indice", () => {
    expect(
      mettreAJourEtoile1(
        { etoile1: true, etoile2: true, etoile3: true },
        "avec l'indice",
      ).etoile1,
    ).toBe(true);
  });
});
