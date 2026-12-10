import { describe, expect, it } from "vitest";
import {
  acquisDepart,
  acquérirGraphèmes,
  calculerProgression,
  chasseReussie,
  chassesAuSon,
  choixPairePiegeReussi,
  couleurGraphèmeDuJour,
  decomposer,
  etoilesGraphème,
  lettreDuJour,
  lettreDuJourDepart,
  mettreAJourEtoile1,
  miseAJourRevision,
  motLisible,
  marquerChasseReussie,
  ouvertureMonde,
  ouvertureMondes,
  ouvertureNiveau,
  ouvertureNiveaux,
  poidsRevision,
  pairesPieges,
  pairesPiegesLisibles,
  presentationMot,
  syllabesDe,
  validationVerte,
  validerGraphèmeParParent,
  voyellesPourSyllabes,
  contenu,
} from "./index";

describe("décomposition", () => {
  it("décompose chocolat et vérifie le recollement", () => {
    const resultat = decomposer("chocolat");
    expect(resultat.graphèmes).toEqual(["ch", "o", "c", "o", "l", "a", "(t)"]);
    expect(resultat.syllabes).toEqual(["cho", "co", "lat"]);
    expect(resultat.lettresMuettes).toEqual(["t"]);
    expect(resultat.recollementValide).toBe(true);
  });

  it("recolle les graphèmes au mot", () => {
    for (const [mot] of contenu.mots) {
      expect(decomposer(mot).recollementValide, mot).toBe(true);
    }
  });

  it("prépare l'affichage de tous les mots sans perdre de lettres", () => {
    for (const [mot] of contenu.mots) {
      const presentation = presentationMot(mot, "ch");
      const affichage = presentation.syllabes
        .flatMap(({ graphèmes }) => graphèmes.map(({ ecrit }) => ecrit))
        .join("");
      expect(affichage, mot).toBe(mot);
    }
  });

  it("met le son du jour en couleur vive et les lettres muettes en gris", () => {
    const presentation = presentationMot("chocolat", "ch");
    const graphèmes = presentation.syllabes.flatMap(({ graphèmes: items }) => items);

    expect(graphèmes[0]).toMatchObject({
      id: "ch",
      ecrit: "ch",
      compose: true,
      couleur: "vive",
    });
    expect(graphèmes.find(({ muet }) => muet)).toMatchObject({
      id: "t",
      muet: true,
      couleur: "normale",
    });
    expect(
      presentationMot("chocolat", "ch", { motsLus: 6 }).syllabes[0].graphèmes[0].couleur,
    ).toBe("normale");
  });
});

describe("mot lisible", () => {
  it("avec acquis_depart + m appris, les mots attendus sont lisibles ou non", () => {
    const appris = [...acquisDepart(), "m"];
    expect(motLisible("lama", appris, "m")).toBe(true);
    expect(motLisible("rame", appris, "m")).toBe(true);
    expect(motLisible("sirop", appris, "m")).toBe(true);
    expect(motLisible("loup", appris, "m")).toBe(false);
    expect(motLisible("chat", appris, "m")).toBe(false);
    expect(motLisible("rose", appris, "m")).toBe(false);
  });

  it("avec acquis_depart + m, p, t, ou appris", () => {
    const appris = [...acquisDepart(), "m", "p", "t", "ou"];
    expect(motLisible("loup", appris, "")).toBe(true);
    expect(motLisible("poule", appris, "")).toBe(true);
    expect(motLisible("chat", appris, "")).toBe(false);
  });

  it("rose reste illisible tant que s_z n'est pas appris", () => {
    const appris = [...acquisDepart(), "m"];
    expect(motLisible("rose", appris, "")).toBe(false);
    expect(motLisible("rose", [...appris, "s_z"], "")).toBe(true);
  });
});

describe("syllabes", () => {
  it("génère les syllabes autorisées pour c", () => {
    expect(syllabesDe("c", voyellesPourSyllabes())).toEqual(["ca", "co", "cu"]);
  });

  it("pour une voyelle, utilise les consonnes simples connues", () => {
    expect(syllabesDe("a", ["m", "p", "h", "y", "a"])).toEqual(["ma", "pa"]);
  });

  it("pour e exclut c et g devant e", () => {
    expect(syllabesDe("e", ["c", "g", "m", "e"])).toEqual(["me"]);
  });

  it("une liste de syllabes vide signifie aucune syllabe générée", () => {
    expect(syllabesDe("s_z", ["s", "o", "e"])).toEqual([]);
  });

  it("h et y ne génèrent pas de syllabes", () => {
    expect(syllabesDe("h", [...voyellesPourSyllabes(), "h"])).toEqual([]);
    expect(syllabesDe("y", [...voyellesPourSyllabes(), "y"])).toEqual([]);
  });
});

describe("acquis importés et lettre du jour", () => {
  it("acquis_depart contient les graphèmes attendus", () => {
    expect(acquisDepart()).toContain("a");
    expect(acquisDepart()).toContain("k");
  });

  it("lettre du jour de départ est m", () => {
    expect(lettreDuJourDepart()).toBe("m");
  });

  it("les graphèmes acquis ou importés reçoivent trois étoiles", () => {
    const etats = acquérirGraphèmes(["a", "m"]);
    expect(etoilesGraphème("a", etats.a)).toMatchObject({ 1: true, 2: true, 3: true, nombre: 3 });
    expect(etoilesGraphème("m", etats.m).nombre).toBe(3);
  });

  it("choisit le premier graphème ouvert non appris", () => {
    expect(lettreDuJour(["a", "i"], ["a", "i", "o", "r"])).toBe("o");
  });
});

describe("étoiles", () => {
  it("étoile 1 demande deux jours sans indice", () => {
    const apresPremier = mettreAJourEtoile1({}, "toute seule", "jour-1");
    expect(etoilesGraphème("m", apresPremier)[1]).toBe(false);
    const apresDeuxieme = mettreAJourEtoile1(apresPremier, "toute seule", "jour-2");
    expect(etoilesGraphème("m", apresDeuxieme)[1]).toBe(true);
  });

  it("étoile 2 demande quatre syllabes lues", () => {
    expect(etoilesGraphème("m", { syllabesLues: 3 })[2]).toBe(false);
    expect(etoilesGraphème("m", { syllabesLues: 4 })[2]).toBe(true);
  });

  it("une liste de syllabes vide demande trois chasses réussies", () => {
    expect(etoilesGraphème("s_z", { chassesReussies: 2 })[2]).toBe(false);
    expect(etoilesGraphème("s_z", { chassesReussies: 3 })[2]).toBe(true);
  });

  it("étoile 3 demande six mots lus", () => {
    expect(etoilesGraphème("m", { motsLus: 5 })[3]).toBe(false);
    expect(etoilesGraphème("m", { motsLus: 6 })[3]).toBe(true);
  });

  it("pas trouvé ternit l'éclat de l'étoile 1 sans retirer l'étoile", () => {
    const deuxReussites = mettreAJourEtoile1({}, "toute seule", "jour-1");
    const reconnue = mettreAJourEtoile1(deuxReussites, "toute seule", "jour-2");
    const ternie = mettreAJourEtoile1(reconnue, "pas trouvé");
    expect(etoilesGraphème("m", ternie)[1]).toBe(true);
    expect(etoilesGraphème("m", ternie).ternie).toBe(true);
  });

  it("deux réussites toute seule de suite ravivent l'étoile 1", () => {
    let etat = mettreAJourEtoile1({}, "pas trouvé");
    etat = mettreAJourEtoile1(etat, "toute seule", "jour-1");
    etat = mettreAJourEtoile1(etat, "toute seule", "jour-2");
    expect(etoilesGraphème("m", etat).ternie).toBe(false);
  });

  it("la validation verte exige les étoiles 1 et 2", () => {
    expect(validationVerte({ etoile1: true, etoile2: true })).toBe(true);
    expect(validationVerte({ etoile1: true, etoile2: false })).toBe(false);
  });
});

describe("ouverture des niveaux et des mondes", () => {
  it("le niveau suivant s'ouvre avec deux étoiles ou une validation parent", () => {
    expect(ouvertureNiveau({ etoile1: true, etoile2: true, etoile3: false })).toBe(true);
    expect(ouvertureNiveau({ etoile1: true, etoile2: false, etoile3: false })).toBe(false);
    expect(ouvertureNiveau({ etoile1: true, etoile2: false, etoile3: false }, true)).toBe(true);
  });

  it("ouvre les niveaux après le premier niveau", () => {
    const resultats = ouvertureNiveaux(["m", "u"], { m: { etoile1: true, etoile2: true } });
    expect(resultats).toEqual([
      { grapheme: "m", ouvert: true },
      { grapheme: "u", ouvert: true },
    ]);
  });

  it("le monde 1 comporte 15 graphèmes et 45 étoiles", () => {
    const monde = contenu.mondes[0];
    expect(monde.graphemes ?? monde.graphèmes).toHaveLength(15);
    expect((monde.graphemes ?? monde.graphèmes).length * 3).toBe(45);
  });

  it("le monde 2 s'ouvre à 27 étoiles du monde 1", () => {
    const monde1 = contenu.mondes[0];
    const etats: Record<string, { etoiles: number }> = {};
    const liste = monde1.graphemes ?? monde1.graphèmes ?? [];
    liste.forEach((grapheme, index) => {
      etats[grapheme] = {
        etoiles: index < 9 ? 3 : 0,
      };
    });
    const ouverts = ouvertureMondes(contenu.mondes, etats);
    expect(ouverts[0].etoiles).toBe(27);
    expect(ouverts[1].ouvert).toBe(true);
  });

  it("le monde 3 comporte 10 graphèmes et le monde 4 s'ouvre à 18 étoiles", () => {
    const monde3 = contenu.mondes[2];
    expect((monde3.graphemes ?? monde3.graphèmes).length).toBe(10);
    expect((monde3.graphemes ?? monde3.graphèmes).length * 3).toBe(30);

    const etats: Record<string, { etoile1: boolean; etoile2: boolean; etoile3: boolean }> = {};
    for (const monde of contenu.mondes) {
      for (const grapheme of monde.graphemes ?? monde.graphèmes ?? []) {
        const indexDansMonde = (monde.graphemes ?? monde.graphèmes ?? []).indexOf(grapheme);
        const complet =
          monde.id === 3
            ? indexDansMonde < 6
            : monde.id === 1 || monde.id === 2;
        etats[grapheme] = {
          etoile1: complet,
          etoile2: complet,
          etoile3: complet,
        };
      }
    }
    const ouverts = ouvertureMondes(contenu.mondes, etats);
    expect(ouverts[2].etoiles).toBe(18);
    expect(ouverts[3].ouvert).toBe(true);
  });

  it("une étoile ternie compte pour ouvrir le niveau suivant", () => {
    let etat = mettreAJourEtoile1({}, "toute seule", "jour-1");
    etat = mettreAJourEtoile1(etat, "toute seule", "jour-2");
    etat = mettreAJourEtoile1({ ...etat, etoile2: true }, "pas trouvé");
    expect(etoilesGraphème("m", etat).nombre).toBeGreaterThanOrEqual(2);
    expect(ouvertureNiveau(etat)).toBe(true);
  });

  it("une étoile ternie conserve le seuil de 60 % du monde", () => {
    const monde = contenu.mondes[0];
    const liste = monde.graphemes ?? monde.graphèmes ?? [];
    const etats: Record<string, { etoile1: boolean; ternie: boolean; etoile2: boolean; etoile3: boolean }> = {};
    liste.forEach((grapheme, index) => {
      etats[grapheme] = {
        etoile1: true,
        ternie: index < 9,
        etoile2: index < 9,
        etoile3: index < 9,
      };
    });
    expect(ouvertureMonde(monde, etats).etoiles).toBeGreaterThanOrEqual(27);
  });

  it("simule le parcours jusqu'aux seuils des quatre mondes", () => {
    const etats = acquérirGraphèmes(acquisDepart());
    etats.m = { etoiles: 1 };
    let progression = calculerProgression(contenu.mondes, etats);
    expect(progression.niveaux.find(({ grapheme }) => grapheme === "u")?.ouvert).toBe(false);
    expect(progression.mondes[0].etoiles).toBe(25);
    expect(progression.mondes[1].ouvert).toBe(false);

    etats.m = { etoiles: 2 };
    progression = calculerProgression(contenu.mondes, etats);
    expect(progression.niveaux.find(({ grapheme }) => grapheme === "u")?.ouvert).toBe(true);
    expect(progression.mondes[1].ouvert).toBe(false);

    etats.u = { etoiles: 1 };
    progression = calculerProgression(contenu.mondes, etats);
    expect(progression.mondes[0].etoiles).toBe(27);
    expect(progression.mondes[1].ouvert).toBe(true);

    etats.p = { etoiles: 3 };
    etats.t = { etoiles: 3 };
    etats.d = { etoiles: 2 };
    progression = calculerProgression(contenu.mondes, etats);
    expect(progression.mondes[1].etoiles).toBe(17);
    expect(progression.mondes[2].ouvert).toBe(false);

    etats.d = { etoiles: 3 };
    progression = calculerProgression(contenu.mondes, etats);
    expect(progression.mondes[1].etoiles).toBe(18);
    expect(progression.mondes[2].ouvert).toBe(true);

    const monde3 = contenu.mondes[2].graphemes ?? contenu.mondes[2].graphèmes ?? [];
    for (const grapheme of monde3.slice(0, 5)) {
      etats[grapheme] = { etoiles: 3 };
    }
    etats[monde3[5]] = { etoiles: 2 };
    progression = calculerProgression(contenu.mondes, etats);
    expect(progression.mondes[2].etoiles).toBe(17);
    expect(progression.mondes[3].ouvert).toBe(false);

    etats[monde3[5]] = { etoiles: 3 };
    progression = calculerProgression(contenu.mondes, etats);
    expect(progression.mondes[2].etoiles).toBe(18);
    expect(progression.mondes[3].ouvert).toBe(true);
  });

  it("conserve l'ouverture d'un niveau même si ses étoiles baissent ensuite", () => {
    const etats = acquérirGraphèmes(acquisDepart());
    etats.m = { etoiles: 2 };
    const premiereOuverture = calculerProgression(contenu.mondes, etats);
    etats.m = { etoiles: 0 };
    const suivants = calculerProgression(
      contenu.mondes,
      etats,
      {},
      premiereOuverture.niveauxOuverts,
      premiereOuverture.mondesOuverts,
    );
    expect(suivants.niveaux.find(({ grapheme }) => grapheme === "u")?.ouvert).toBe(true);
  });

  it("empêche une validation parentale de supprimer la dernière lettre du jour", () => {
    let appris = acquisDepart();
    let etats = acquérirGraphèmes(appris);
    let progression = calculerProgression(contenu.mondes, etats);
    let courante = "m";

    while (true) {
      const resultat = validerGraphèmeParParent(
        courante,
        appris,
        etats,
        progression.niveauxOuverts,
        progression.mondesOuverts,
      );
      if (!resultat.ok) {
        expect(resultat.raison).toBe("sans-lettre-du-jour");
        expect(courante).toBe("z");
        break;
      }

      expect(resultat.lettreDuJour).toBeTruthy();
      appris = resultat.appris;
      etats = resultat.graphèmes;
      courante = resultat.lettreDuJour;
      progression = calculerProgression(
        contenu.mondes,
        etats,
        Object.fromEntries(
          Object.entries(etats).map(([id, etat]) => [
            id,
            etat.valideParParent === true,
          ]),
        ),
        resultat.niveauxOuverts,
        resultat.mondesOuverts,
      );
    }
  });

  it("choisit une prochaine lettre après une validation parentale", () => {
    const appris = acquisDepart();
    const etats = acquérirGraphèmes(appris);
    etats.m = { etoiles: 2 };
    etats.u = { etoiles: 1 };
    const progression = calculerProgression(contenu.mondes, etats);
    const resultat = validerGraphèmeParParent(
      "m",
      appris,
      etats,
      progression.niveauxOuverts,
      progression.mondesOuverts,
    );

    expect(resultat.ok).toBe(true);
    if (resultat.ok) {
      expect(resultat.appris).toContain("m");
      expect(resultat.lettreDuJour).toBe("u");
      expect(resultat.graphèmes.m.valideParParent).toBe(true);
    }
  });
});

describe("couleur du jour", () => {
  it("le grapheme du jour est vif avant son étoile 3", () => {
    expect(couleurGraphèmeDuJour("m", "m", { motsLus: 5 })).toBe("vive");
  });

  it("il redevient normal après l'étoile 3", () => {
    expect(couleurGraphèmeDuJour("m", "m", { motsLus: 6 })).toBe("normale");
  });

  it("les graphèmes composés restent repérés avec un arc", () => {
    expect(contenu.graphemes.ch?.ecrit).toBe("ch");
  });
});

describe("chasse au son et paires pièges", () => {
  it("valide la chasse seulement quand toutes les lettres cibles, et elles seules, sont choisies", () => {
    const chasse = chassesAuSon(acquisDepart(), "m").find(({ mot }) => mot === "ma");
    expect(chasse).toBeDefined();
    if (!chasse) return;

    const cibles = chasse.lettres.filter(({ cible }) => cible).map(({ index }) => index);
    expect(chasseReussie(chasse, cibles)).toBe(true);
    expect(chasseReussie(chasse, [...cibles, 1])).toBe(false);
    expect(chasseReussie(chasse, [])).toBe(false);
  });

  it("n'inclut pas un mot où le son demandé n'apparaît qu'en lettre muette", () => {
    const graphèmesConnus = Object.keys(contenu.graphemes);
    expect(chassesAuSon(graphèmesConnus, "t").some(({ mot }) => mot === "chocolat")).toBe(
      false,
    );
  });

  it("compte les chasses réussies pour l'étoile 2 des graphèmes sans syllabes", () => {
    let etats = {};
    for (let index = 0; index < 3; index += 1) {
      etats = marquerChasseReussie(etats);
    }
    expect(etoilesGraphème("s_z", etats)[2]).toBe(true);
  });

  it("prépare toutes les paires pièges du contenu et valide le mot lu", () => {
    const paires = pairesPieges();
    expect(paires).toHaveLength(15);
    expect(paires).toContainEqual({ son: "ou", mots: ["mot", "mou"] });
    expect(choixPairePiegeReussi(paires[0], "mot", "mot")).toBe(true);
    expect(choixPairePiegeReussi(paires[0], "mot", "mou")).toBe(false);
  });

  it("ne propose aucune paire au départ et n'ouvre qu'une paire dont les deux mots sont lisibles", () => {
    expect(pairesPiegesLisibles(acquisDepart())).toEqual([]);

    const appris = [...acquisDepart(), "m", "o", "t", "ou"];
    const lisibles = pairesPiegesLisibles(appris);

    expect(lisibles).toContainEqual({ son: "ou", mots: ["mot", "mou"] });
    expect(
      lisibles.every(({ mots }) =>
        mots.every((mot) => motLisible(mot, appris, "")),
      ),
    ).toBe(true);
  });
});

describe("révision pondérée", () => {
  it("applique poids 6-score", () => {
    expect(poidsRevision(0)).toBe(6);
    expect(poidsRevision(5)).toBe(1);
  });

  it("toute seule ajoute 1 au score, pas trouvé enlève 1", () => {
    expect(miseAJourRevision({ score: 2 }, "toute seule").score).toBe(3);
    expect(miseAJourRevision({ score: 2 }, "pas trouvé").score).toBe(1);
  });

  it("avec l'indice laisse le score inchangé", () => {
    expect(miseAJourRevision({ score: 2 }, "avec l'indice").score).toBe(2);
  });

  it("borne le score entre 0 et 5", () => {
    expect(miseAJourRevision({ score: 5 }, "toute seule").score).toBe(5);
    expect(miseAJourRevision({ score: 0 }, "pas trouvé").score).toBe(0);
  });
});
