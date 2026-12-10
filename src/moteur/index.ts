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

export interface MotPourLecture {
  mot: string;
  syllabes: string[];
  graphèmes: string[];
}

export interface GraphemeAffiche {
  id: GraphemeId;
  ecrit: string;
  muet: boolean;
  compose: boolean;
  couleur: "vive" | "normale";
}

export interface SyllabeAffichee {
  graphèmes: GraphemeAffiche[];
}

export interface PresentationMot {
  mot: string;
  syllabes: SyllabeAffichee[];
}

export interface LettreChasse {
  index: number;
  lettre: string;
  cible: boolean;
}

export interface GraphemeChasse {
  id: GraphemeId;
  ecrit: string;
  muet: boolean;
  indexLettres: number[];
}

export interface ChasseAuSon {
  son: GraphemeId;
  mot: string;
  syllabes: { graphèmes: GraphemeChasse[] }[];
  lettres: LettreChasse[];
}

export interface PairePiege {
  son: GraphemeId;
  mots: [string, string];
}

export interface PairesPiegesSon {
  son: GraphemeId;
  mots: [string, string][];
}

export interface SyllabePourLecture {
  syllabe: string;
  graphèmes: GraphemeId[];
}

export interface SeanceDuJour {
  revisions: GraphemeId[];
  syllabes: string[];
  mots: MotPourLecture[];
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

export interface Progression {
  mondes: MondeOuvert[];
  niveaux: NiveauOuvert[];
  graphèmesOuverts: GraphemeId[];
  mondesOuverts: Record<number, boolean>;
  niveauxOuverts: Record<GraphemeId, boolean>;
}

export type ResultatValidationParent =
  | {
      ok: true;
      appris: GraphemeId[];
      graphèmes: Record<GraphemeId, EtatGraphheme>;
      mondesOuverts: Record<number, boolean>;
      niveauxOuverts: Record<GraphemeId, boolean>;
      lettreDuJour: GraphemeId;
    }
  | {
      ok: false;
      raison: "niveau-ferme" | "deja-appris" | "sans-lettre-du-jour";
    };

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
  paires_pieges: PairesPiegesSon[];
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

export function presentationMot(
  mot: string,
  duJour: GraphemeId,
  etatDuJour: EtatGraphheme = {},
): PresentationMot {
  const notation = motNotation.get(mot);
  if (!notation) {
    throw new Error(`Mot inconnu dans contenu.json : ${mot}`);
  }

  const syllabes = notation.split("-").map((syllabeNotation) => ({
    graphèmes: syllabeNotation.split(".").map((morceau) => {
      const muet = morceau.startsWith("(") && morceau.endsWith(")");
      const id = morceau.replace(/[()]/g, "");
      const data = contenu.graphemes[id];
      const ecrit = data?.ecrit ?? id;
      const couleur: GraphemeAffiche["couleur"] =
        !muet && couleurGraphèmeDuJour(id, duJour, etatDuJour) === "vive"
          ? "vive"
          : "normale";
      return {
        id,
        ecrit,
        muet,
        compose: ecrit.length > 1,
        couleur,
      };
    }),
  }));

  return { mot, syllabes };
}

export function chassesAuSon(
  appris: readonly GraphemeId[],
  duJour: GraphemeId,
): ChasseAuSon[] {
  return motsLisiblesAvecGraphème(appris, duJour, duJour).map(({ mot }) => {
    const presentation = presentationMot(mot, duJour);
    const lettres: LettreChasse[] = [];
    const syllabes = presentation.syllabes.map(({ graphèmes }) => ({
      graphèmes: graphèmes.map(({ id, ecrit, muet }) => {
        const indexLettres = [...ecrit].map((lettre) => {
          const index = lettres.length;
          lettres.push({
            index,
            lettre,
            cible: !muet && id === duJour,
          });
          return index;
        });
        return { id, ecrit, muet, indexLettres };
      }),
    }));

    return { son: duJour, mot, syllabes, lettres };
  });
}

export function chasseReussie(
  chasse: ChasseAuSon,
  lettresChoisies: readonly number[],
): boolean {
  const cibles = new Set(
    chasse.lettres.filter(({ cible }) => cible).map(({ index }) => index),
  );
  const choisies = new Set(lettresChoisies);
  return (
    cibles.size > 0 &&
    choisies.size === cibles.size &&
    [...cibles].every((index) => choisies.has(index))
  );
}

export function marquerChasseReussie<T extends EtatGraphheme>(
  etat: T,
): T & { chassesReussies: number } {
  return {
    ...etat,
    chassesReussies: (etat.chassesReussies ?? 0) + 1,
  };
}

export function pairesPieges(): PairePiege[] {
  return contenu.paires_pieges.flatMap(({ son, mots }) =>
    mots.map((paire) => ({ son, mots: paire })),
  );
}

export function pairesPiegesLisibles(
  appris: readonly GraphemeId[],
): PairePiege[] {
  return pairesPieges().filter(({ mots }) =>
    mots.every((mot) => motLisible(mot, appris, "")),
  );
}

export function choixPairePiegeReussi(
  paire: PairePiege,
  motLu: string,
  motChoisi: string,
): boolean {
  return paire.mots.includes(motLu) && motChoisi === motLu;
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

export function motsLisibles(
  appris: readonly GraphemeId[],
  duJour: GraphemeId,
): MotPourLecture[] {
  return contenu.mots.flatMap(([mot]) => {
    if (!motLisible(mot, appris, duJour)) return [];
    const decomposition = decomposer(mot);
    return [{
      mot,
      syllabes: decomposition.syllabes,
      graphèmes: decomposition.graphèmes,
    }];
  });
}

export function motsLisiblesAvecGraphème(
  appris: readonly GraphemeId[],
  duJour: GraphemeId,
  grapheme: GraphemeId,
): MotPourLecture[] {
  return motsLisibles(appris, duJour).filter(({ mot }) =>
    decomposer(mot).graphemes.includes(grapheme),
  );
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

export function graphèmesDeSyllabe(
  syllabe: string,
  grapheme: GraphemeId,
): GraphemeId[] {
  const ecrit = contenu.graphemes[grapheme]?.ecrit;
  if (!ecrit || syllabe === ecrit) return [grapheme];
  const autreGraphème = (reste: string): GraphemeId =>
    Object.entries(contenu.graphemes).find(
      ([id, data]) => id !== grapheme && data.ecrit === reste,
    )?.[0] ?? reste;

  if (syllabe.startsWith(ecrit)) {
    return [grapheme, autreGraphème(syllabe.slice(ecrit.length))];
  }
  if (syllabe.endsWith(ecrit)) {
    return [autreGraphème(syllabe.slice(0, -ecrit.length)), grapheme];
  }
  return [syllabe];
}

export function syllabesLisibles(
  appris: readonly GraphemeId[],
): SyllabePourLecture[] {
  const syllabes = new Map<string, SyllabePourLecture>();
  for (const grapheme of appris) {
    for (const syllabe of syllabesDe(grapheme, appris)) {
      if (!syllabes.has(syllabe)) {
        syllabes.set(syllabe, {
          syllabe,
          graphèmes: graphèmesDeSyllabe(syllabe, grapheme),
        });
      }
    }
  }
  return [...syllabes.values()];
}

export function marquerLecture(
  etats: Record<GraphemeId, EtatGraphheme>,
  graphèmes: readonly GraphemeId[],
  type: "syllabesLues" | "motsLus",
): Record<GraphemeId, EtatGraphheme> {
  const suivants = { ...etats };
  for (const grapheme of new Set(graphèmes)) {
    if (grapheme.startsWith("(") && grapheme.endsWith(")")) continue;
    const etat = suivants[grapheme] ?? {};
    suivants[grapheme] = {
      ...etat,
      [type]: (etat[type] ?? 0) + 1,
    };
  }
  return suivants;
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
  contexte: "revision" | "seance" = "revision",
): EtatGraphheme {
  const jours = new Set(etat.joursReussisTouteSeule ?? []);
  let consecutives = etat.reussitesConsecutivesTouteSeule ?? 0;

  if (resultat === "toute seule") {
    if (jour) jours.add(jour);
    consecutives += 1;
  } else if (resultat === "pas trouvé") {
    consecutives = 0;
  }

  const reconnue = etat.etoile1 === true || jours.size >= 2;
  const ternie =
    contexte === "revision" && resultat === "pas trouvé" && reconnue;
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
  niveauxDejaOuverts: Record<GraphemeId, boolean> = {},
  mondeOuvert = true,
): NiveauOuvert[] {
  let niveauPrecedentOuvert = mondeOuvert;
  return listeNiveaux.map((grapheme, index) => {
    const ouvert =
      niveauxDejaOuverts[grapheme] === true ||
      (niveauPrecedentOuvert &&
        (index === 0 ||
          ouvertureNiveau(
            etats[listeNiveaux[index - 1]],
            validationParent[listeNiveaux[index - 1]] === true,
          )));
    niveauPrecedentOuvert = ouvert;
    return { grapheme, ouvert };
  });
}

export function calculerProgression(
  mondes: readonly Monde[],
  etats: Record<GraphemeId, EtatGraphheme>,
  validationParent: Record<GraphemeId, boolean> = {},
  niveauxDejaOuverts: Record<GraphemeId, boolean> = {},
  mondesDejaOuverts: Record<number, boolean> = {},
): Progression {
  const mondesCalculés = ouvertureMondes(mondes, etats, mondesDejaOuverts);
  const niveaux: NiveauOuvert[] = [];
  for (const [index, monde] of mondes.entries()) {
    niveaux.push(
      ...ouvertureNiveaux(
        monde.graphemes ?? monde.graphèmes ?? [],
        etats,
        validationParent,
        niveauxDejaOuverts,
        mondesCalculés[index]?.ouvert === true,
      ),
    );
  }
  const niveauxOuverts = Object.fromEntries(
    niveaux.map(({ grapheme, ouvert }) => [
      grapheme,
      ouvert || niveauxDejaOuverts[grapheme] === true,
    ]),
  );
  const mondesOuverts = Object.fromEntries(
    mondesCalculés.map(({ mondeId, ouvert }) => [
      mondeId,
      ouvert || mondesDejaOuverts[mondeId] === true,
    ]),
  );
  const niveauxMisAJour = niveaux.map((niveau) => ({
    ...niveau,
    ouvert: niveauxOuverts[niveau.grapheme] === true,
  }));
  return {
    mondes: mondesCalculés,
    niveaux: niveauxMisAJour,
    graphèmesOuverts: niveauxMisAJour
      .filter(({ ouvert }) => ouvert)
      .map(({ grapheme }) => grapheme),
    mondesOuverts,
    niveauxOuverts,
  };
}

export function graphèmesOuverts(
  etats: Record<GraphemeId, EtatGraphheme>,
  validationParent: Record<GraphemeId, boolean> = {},
  niveauxDejaOuverts: Record<GraphemeId, boolean> = {},
  mondesDejaOuverts: Record<number, boolean> = {},
): GraphemeId[] {
  return calculerProgression(
    contenu.mondes,
    etats,
    validationParent,
    niveauxDejaOuverts,
    mondesDejaOuverts,
  ).graphèmesOuverts;
}

export function validerGraphèmeParParent(
  grapheme: GraphemeId,
  appris: readonly GraphemeId[],
  etats: Record<GraphemeId, EtatGraphheme>,
  niveauxDejaOuverts: Record<GraphemeId, boolean> = {},
  mondesDejaOuverts: Record<number, boolean> = {},
): ResultatValidationParent {
  if (appris.includes(grapheme)) {
    return { ok: false, raison: "deja-appris" };
  }

  const progressionAvant = calculerProgression(
    contenu.mondes,
    etats,
    Object.fromEntries(
      Object.entries(etats).map(([id, etat]) => [
        id,
        etat.valideParParent === true,
      ]),
    ),
    niveauxDejaOuverts,
    mondesDejaOuverts,
  );
  if (!progressionAvant.graphèmesOuverts.includes(grapheme)) {
    return { ok: false, raison: "niveau-ferme" };
  }

  const graphèmes = {
    ...etats,
    [grapheme]: {
      ...etats[grapheme],
      valideParParent: true,
    },
  };
  const apprentissagesSuivants = [...appris, grapheme];
  const validations = Object.fromEntries(
    Object.entries(graphèmes).map(([id, etat]) => [
      id,
      etat.valideParParent === true,
    ]),
  );
  const progressionSuivante = calculerProgression(
    contenu.mondes,
    graphèmes,
    validations,
    niveauxDejaOuverts,
    mondesDejaOuverts,
  );
  const suivante = lettreDuJour(
    apprentissagesSuivants,
    progressionSuivante.graphèmesOuverts,
  );
  if (!suivante) {
    return { ok: false, raison: "sans-lettre-du-jour" };
  }
  return {
    ok: true,
    appris: apprentissagesSuivants,
    graphèmes,
    mondesOuverts: progressionSuivante.mondesOuverts,
    niveauxOuverts: progressionSuivante.niveauxOuverts,
    lettreDuJour: suivante,
  };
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
  mondesDejaOuverts: Record<number, boolean> = {},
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
      mondesDejaOuverts[monde.id] === true ||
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

export function revisionsDeSeance(
  appris: readonly GraphemeId[],
  etats: Record<GraphemeId, EtatGraphheme>,
  aleatoire: () => number = Math.random,
): GraphemeId[] {
  const classes = [...appris].sort(
    (a, b) => (etats[a]?.score ?? 0) - (etats[b]?.score ?? 0),
  );
  const fragiles = classes.slice(0, 2);
  const solides = classes.filter((grapheme) => !fragiles.includes(grapheme)).slice(-4);
  const solide =
    solides[Math.floor(aleatoire() * solides.length)] ?? classes[classes.length - 1];
  return [solide, ...fragiles].filter(
    (grapheme): grapheme is GraphemeId => Boolean(grapheme),
  );
}

export function preparerSeanceDuJour(
  appris: readonly GraphemeId[],
  duJour: GraphemeId,
  etats: Record<GraphemeId, EtatGraphheme>,
  aleatoire: () => number = Math.random,
): SeanceDuJour {
  const graphèmesConnus = [...new Set([...appris, duJour])];
  return {
    revisions: revisionsDeSeance(appris, etats, aleatoire),
    syllabes: syllabesDe(duJour, graphèmesConnus).slice(0, 4),
    mots: motsLisiblesAvecGraphème(appris, duJour, duJour).slice(0, 5),
  };
}

export function tirerRevisions(
  appris: readonly GraphemeId[],
  etats: Record<GraphemeId, EtatGraphheme>,
  nombre: number,
  aleatoire: () => number = Math.random,
): GraphemeId[] {
  if (nombre <= 0) return [];

  function ordrePondere(candidats: GraphemeId[]): GraphemeId[] {
    const restants = [...candidats];
    const ordre: GraphemeId[] = [];
    while (restants.length > 0) {
      const poids = restants.map((grapheme) =>
        poidsRevision(etats[grapheme]?.score ?? 0),
      );
      const total = poids.reduce((somme, valeur) => somme + valeur, 0);
      let tirage = aleatoire() * total;
      const index = poids.findIndex((valeur) => {
        tirage -= valeur;
        return tirage < 0;
      });
      ordre.push(restants.splice(index < 0 ? restants.length - 1 : index, 1)[0]);
    }
    return ordre;
  }

  function chercher(
    resultat: GraphemeId[],
    occurrences: Map<GraphemeId, number>,
  ): GraphemeId[] | null {
    if (resultat.length >= nombre) return resultat;
    const precedent = resultat[resultat.length - 1];
    const candidats = appris.filter(
      (grapheme) =>
        grapheme !== precedent && (occurrences.get(grapheme) ?? 0) < 2,
    );
    if (candidats.length === 0) return null;

    for (const choisi of ordrePondere(candidats)) {
      const suivantes = new Map(occurrences);
      suivantes.set(choisi, (suivantes.get(choisi) ?? 0) + 1);
      const solution = chercher([...resultat, choisi], suivantes);
      if (solution) return solution;
    }
    return null;
  }

  return chercher([], new Map()) ?? [];
}

export function revisionsLibres(
  appris: readonly GraphemeId[],
  etats: Record<GraphemeId, EtatGraphheme>,
  aleatoire: () => number = Math.random,
): GraphemeId[] {
  return tirerRevisions(appris, etats, 10, aleatoire);
}

export function poidsRevision(score: number): number {
  const borne = Math.max(0, Math.min(5, Math.round(score)));
  return 6 - borne;
}
