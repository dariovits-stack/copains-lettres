import { describe, expect, it } from "vitest";
import exempleV2 from "./exemple-v2.test.json";
import {
  creerSauvegarde,
  etatInitial,
  exporterEtatJson,
  importerEtatJson,
  importerSauvegardeV2,
} from "./stockage";

describe("sauvegarde de progression", () => {
  it("importe une sauvegarde v2 exemple avec lettres, scores, jours et dessins", () => {
    const importe = importerSauvegardeV2(exempleV2);

    expect(importe.appris).toEqual(["a", "m", "ou"]);
    expect(importe.courant).toBe("p");
    expect(importe.depuis).toBe("2026-12-10");
    expect(importe.graphèmes.a).toMatchObject({
      score: 3,
      ok: 4,
      indice: 1,
      pasTrouve: 0,
      etoiles: 3,
    });
    expect(importe.graphèmes.m).toMatchObject({
      score: 3,
      ok: 6,
      indice: 2,
      pasTrouve: 1,
      etoiles: 3,
    });
    expect(importe.graphèmes.m.joursReussisTouteSeule).toEqual(["2026-12-08"]);
    expect(importe.dessins).toEqual(exempleV2.dessins);
  });

  it("exporte puis importe exactement le même état", () => {
    const initial = etatInitial();
    initial.appris = [...initial.appris, "m"];
    initial.courant = "u";
    initial.depuis = "2026-12-10";
    initial.graphèmes.m = {
      score: 4,
      ok: 7,
      indice: 2,
      pasTrouve: 1,
      etoile1: true,
      etoile2: true,
      etoile3: false,
      etoiles: 2,
    };
    initial.dessins.m = "dessin-inventé";

    const texte = exporterEtatJson(initial);
    expect(JSON.parse(texte)).toEqual(creerSauvegarde(initial));
    expect(importerEtatJson(texte)).toEqual(initial);
  });

  it("refuse un fichier JSON invalide et une version inconnue sans écraser", () => {
    expect(() => importerEtatJson("{bad")).toThrow("JSON valide");
    expect(() =>
      importerEtatJson(JSON.stringify({
        application: "copains-des-lettres",
        version: 99,
        donnees: etatInitial(),
      })),
    ).toThrow("version");
  });

  it("refuse une sauvegarde ancienne invalide", () => {
    expect(() => importerSauvegardeV2({ stats: {}, connues: ["lettre-inconnue"] }))
      .toThrow("invalide");
  });
});
