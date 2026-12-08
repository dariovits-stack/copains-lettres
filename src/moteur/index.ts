import contenuJson from "../donnees/contenu.json";

export type GraphemeId = string;

export interface GraphemeData {
  ecrit: string;
  nom: string;
  son: string;
  histoire: string;
  geste: string;
  emoji: string;
  type: string;
  syllabes?: string[];
}

export interface Monde {
  id: number;
  nom: string;
  graphèmes: string[];
  graphemes?: string[];
}

export interface Decomposition {
  graphèmes: string[];
  graphemes: string[];
  syllabes: string[];
  lettresMuettes: string[];
  lettres_muettes: string[];
  recollementValide: boolean;
}

export interface EtatGraphheme {
  etoiles?: number;
  etoile1?: boolean;
  etoile2?: boolean;
  etoile3?: boolean;
  ternie?: boolean;
  joursReussisTouteSeule?: string[];
  reussitesConsecutivesTouteSeule?: number;
  syllabesLues?: number;
  motsLus?: number;
  chassesReussies?: number;
  pasTrouveRevision?: boolean;
  score?: number;
  valideParParent?: boolean;
}

export interface EtatMoteur {
  appris?: GraphemeId[];
  duJour?: GraphemeId;
  graphèmes?: Record<GraphemeId, EtatGraphheme>;
  graphèmesOuverts?: Record<GraphemeId, boolean>;
  niveauxValides?: Record<GraphemeId, boolean>;
  [cle: string]: unknown;
}

export interface Etoiles {
  1: boolean;
  2: boolean;
  3: boolean;
  ternie: boolean;
  nombre: number;
}

export interface NiveauOuvert {
  grapheme: GraphemeId;
  ouvert: boolean;
}

export interface MondeOuvert {
  mondeId: number;
  ouvert: boolean;
  etoiles: number;
  possibles: number;
  pourcentage: number;
}

export interface Content {
  version: number;
  mondes: Monde[];
  graphemes: Record<GraphemeId, GraphemeData>;
  mots: [string, string][];
  regles: Record<string, string | string[]>;
}

export const contenu = contenuJson as unknown as Content;

const motNotation = new Map(contenu.mots.map(([mot, notation]) => [mot, notation]));

export function acquisDepart(): GraphemeId[] {
  const acquis = contenu.regles.acquis_depart;
  return Array.isArray(acquis) ? [...acquis] : [];
}

export function lettreDuJourDepart(): GraphemeId {
  const lettre = contenu.regles.lettre_du_jour_depart;
  return typeof lettre === "string" ? lettre : "";
}

export function voyellesPourSyllabes(): GraphemeId[] {
  const voyelles = contenu.regles.voyelles_pour_syllabes;
  return Array.isArray(voyelles) ? [...voyelles] : [];
}

export function decomposer(mot: string): Decomposition {
  const notation = motNotation.get(mot);
  if (!notation) {
    throw new Error(`Mot inconnu dans contenu.json : ${mot}`);
  }

  const graphemesAvecMuets: string[] = [];
  const graphemes: string[] = [];
  const lettresMuettes: string[] = [];
  const syllabes: string[] = [];

  for (const syllabeNotation of notation.split("-")) {
    const morceaux = syllabeNotation.split(".");
    let syllabeAffichee = "";

    for (const morceau of morceaux) {
      const muet = morceau.startsWith("(") && morceau.endsWith(")");
      const grapheme = morceau.replace(/[()]/g, "");

      if (muet) {
        graphemesAvecMuets.push(`(${grapheme})`);
        lettresMuettes.push(grapheme);
        syllabeAffichee += grapheme;
      } else {
        graphemesAvecMuets.push(grapheme);
        graphemes.push(grapheme);
        syllabeAffichee += grapheme;
      }
    }

    if (syllabeAffichee) {
      syllabes.push(syllabeAffichee);
    }
  }

  const graphemesReels = graphemesAvecMuets.map((grapheme) => {
    const graphemeId = grapheme.replace(/[()]/g, "");
    return contenu.graphemes[graphemeId]?.ecrit ?? graphemeId;
  });
  const recollementValide = graphemesReels.join("") === mot;

  return {
    graphèmes: graphemesAvecMuets,
    graphemes,
    syllabes,
    lettresMuettes,
    lettres_muettes: [...lettresMuettes],
    recollementValide,
  };
}

export function motLisible(
  mot: string,
  appris: readonly GraphemeId[],
  duJour: GraphemeId,
): boolean {
  const decomposition = decomposer(mot);
  const apprisSet = new Set([...appris, duJour]);

  return decomposition.graphèmes.every((grapheme) => {
    const muet = grapheme.startsWith("(") && grapheme.endsWith(")");
    if (muet) return true;
    return apprisSet.has(grapheme);
  });
}

export function syllabesDe(
  grapheme: GraphemeId,
  appris: readonly GraphemeId[],
): string[] {
  const data = contenu.graphemes[grapheme];
  if (!data) return [];

  if (Object.prototype.hasOwnProperty.call(data, "syllabes")) {
    return [...(data.syllabes ?? [])];
  }

  if (data.type === "voyelle") {
    const consonnesConnues = new Set(
      [...appris].filter((id) => contenu.graphemes[id]?.type === "consonne"),
    );
    return [...consonnesConnues]
      .filter((id) => id !== "h" && id !== "y")
      .filter((id) => {
        if (id === "c" || id === "g") {
          return !["e", "i", "é"].includes(grapheme);
        }
        return true;
      })
      .map((id) => `${contenu.graphemes[id]?.ecrit ?? id}${grapheme}`);
  }

  if (data.type !== "consonne") return [];
  if (grapheme === "h" || grapheme === "y") return [];

  const voyellesConnues = new Set(
    voyellesPourSyllabes().filter((voyelle) => appris.includes(voyelle)),
  );
  const ecrit = data.ecrit;

  return [...voyellesConnues]
    .filter((voyelle) => {
      if (grapheme === "c" || grapheme === "g") {
        return !["e", "i", "é"].includes(voyelle);
      }
      return true;
    })
    .map((voyelle) => `${ecrit}${voyelle}`)
    .sort((a, b) => a.localeCompare(b, "fr"));
}

export function etoilesGraphème(
  grapheme: GraphemeId,
  etat: EtatGraphheme = {},
): Etoiles {
  const etoilesImportees =
    typeof etat.etoiles === "number"
      ? Math.max(0, Math.min(3, etat.etoiles))
      : undefined;
  const etoile1 =
    typeof etat.etoile1 === "boolean"
      ? etat.etoile1
      : etoilesImportees !== undefined
        ? etoilesImportees >= 1
        : (etat.joursReussisTouteSeule?.length ?? 0) >= 2;
  const etoile2 =
    typeof etat.etoile2 === "boolean"
      ? etat.etoile2
      : etoilesImportees !== undefined
        ? etoilesImportees >= 2
        : (etat.syllabesLues ?? 0) >= 4 ||
          (contenu.graphemes[grapheme]?.syllabes?.length === 0 &&
            (etat.chassesReussies ?? 0) >= 3);
  const etoile3 =
    typeof etat.etoile3 === "boolean"
      ? etat.etoile3
      : etoilesImportees !== undefined
        ? etoilesImportees >= 3
        : (etat.motsLus ?? 0) >= 6;
  const ternie =
    etat.ternie === true ||
    (etat.pasTrouveRevision === true &&
      (etat.reussitesConsecutivesTouteSeule ?? 0) < 2);
  const nombre =
    (etoile1 ? 1 : 0) +
    (etoile2 ? 1 : 0) +
    (etoile3 ? 1 : 0);

  return { 1: etoile1, 2: etoile2, 3: etoile3, ternie, nombre };
}

export const etoilesGrapheme = etoilesGraphème;
export const etoiles = etoilesGraphème;

export function mettreAJourEtoile1(
  etat: EtatGraphheme,
  resultat: "toute seule" | "avec l'indice" | "pas trouvé",
  jour?: string,
): EtatGraphheme {
  const jours = new Set(etat.joursReussisTouteSeule ?? []);
  let consecutives = etat.reussitesConsecutivesTouteSeule ?? 0;

  if (resultat === "toute seule") {
    if (jour) jours.add(jour);
    consecutives += 1;
  } else if (resultat === "pas trouvé") {
    consecutives = 0;
  }

  const reconnue = jours.size >= 2;
  const ternie = resultat === "pas trouvé" && reconnue;
  return {
    ...etat,
    joursReussisTouteSeule: [...jours],
    reussitesConsecutivesTouteSeule: consecutives,
    etoile1: reconnue,
    ternie: ternie || (consecutives >= 2 ? false : etat.ternie),
  };
}

export function acquérirGraphèmes(
  appris: readonly GraphemeId[],
  graphèmesEtats: Record<GraphemeId, EtatGraphheme> = {},
): Record<GraphemeId, EtatGraphheme> {
  const suivants = { ...graphèmesEtats };
  for (const grapheme of appris) {
    suivants[grapheme] = {
      ...suivants[grapheme],
      etoile1: true,
      etoile2: true,
      etoile3: true,
      ternie: false,
      etoiles: 3,
    };
  }
  return suivants;
}

export const acquisImportes = acquérirGraphèmes;

export function validationVerte(
  etat: EtatGraphheme,
): boolean {
  const etoiles = etoilesGraphème("", etat);
  return etoiles[1] && etoiles[2];
}

export function ouvertureNiveau(
  niveauPrecedent: EtatGraphheme | undefined,
  niveauParentValide = false,
): boolean {
  if (!niveauPrecedent) return true;
  const etoiles = etoilesGraphème("", niveauPrecedent).nombre;
  return etoiles >= 2 || niveauParentValide;
}

export function ouvertureNiveaux(
  listeNiveaux: readonly GraphemeId[],
  etats: Record<GraphemeId, EtatGraphheme>,
  validationParent: Record<GraphemeId, boolean> = {},
): NiveauOuvert[] {
  return listeNiveaux.map((grapheme, index) => {
    if (index === 0) return { grapheme, ouvert: true };
    const precedent = listeNiveaux[index - 1];
    return {
      grapheme,
      ouvert: ouvertureNiveau(
        etats[precedent],
        validationParent[precedent] === true,
      ),
    };
  });
}

export function ouvertureMonde(
  monde: Monde,
  graphèmeEtats: Record<GraphemeId, EtatGraphheme>,
): MondeOuvert {
  let etoiles = 0;
  for (const grapheme of monde.graphemes ?? monde.graphèmes ?? []) {
    etoiles += etoilesGraphème(grapheme, graphèmeEtats[grapheme]).nombre;
  }
  const possibles =
    (monde.graphemes ?? monde.graphèmes ?? []).length * 3;
  return {
    mondeId: monde.id,
    ouvert: monde.id === 1 || etoiles / possibles >= 0.6,
    etoiles,
    possibles,
    pourcentage: possibles === 0 ? 0 : (etoiles / possibles) * 100,
  };
}

export function ouvertureMondes(
  mondes: readonly Monde[],
  graphèmeEtats: Record<GraphemeId, EtatGraphheme>,
): MondeOuvert[] {
  const resultats: MondeOuvert[] = [];
  let precedentDisponible = true;

  for (const monde of mondes) {
    const liste = monde.graphemes ?? monde.graphèmes ?? [];
    let etoiles = 0;
    for (const grapheme of liste) {
      etoiles += etoilesGraphème(grapheme, graphèmeEtats[grapheme]).nombre;
    }
    const possibles = liste.length * 3;
    const ouvert: boolean =
      monde.id === 1 ||
      (precedentDisponible &&
        resultats[resultats.length - 1].etoiles /
          resultats[resultats.length - 1].possibles >=
          0.6);
    resultats.push({
      mondeId: monde.id,
      ouvert,
      etoiles,
      possibles,
      pourcentage: possibles === 0 ? 0 : (etoiles / possibles) * 100,
    });
    precedentDisponible = ouvert;
  }
  return resultats;
}

export function lettreDuJour(
  appris: readonly GraphemeId[],
  graphèmesOuverts: readonly GraphemeId[],
  ordre = contenu.mondes.flatMap((monde) =>
    monde.graphemes ?? monde.graphèmes ?? [],
  ),
): GraphemeId | undefined {
  const apprisSet = new Set(appris);
  const ouvertsSet = new Set(graphèmesOuverts);
  return ordre.find(
    (grapheme) => ouvertsSet.has(grapheme) && !apprisSet.has(grapheme),
  );
}

export function couleurGraphèmeDuJour(
  grapheme: GraphemeId,
  duJour: GraphemeId,
  etat: EtatGraphheme,
): "vive" | "normale" {
  if (grapheme !== duJour) return "normale";
  return etoilesGraphème(grapheme, etat)[3] ? "normale" : "vive";
}

export function miseAJourRevision(
  etat: EtatGraphheme,
  resultat: "toute seule" | "avec l'indice" | "pas trouvé",
): EtatGraphheme {
  const precedent = etat.score ?? 0;
  const score =
    resultat === "toute seule"
      ? Math.min(5, precedent + 1)
      : resultat === "pas trouvé"
        ? Math.max(0, precedent - 1)
        : precedent;
  return { ...etat, score };
}

export function poidsRevision(score: number): number {
  const borne = Math.max(0, Math.min(5, Math.round(score)));
  return 6 - borne;
}
