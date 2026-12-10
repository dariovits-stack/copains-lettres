import {
  acquisDepart,
  acquérirGraphèmes,
  calculerProgression,
  contenu,
  lettreDuJourDepart,
  type EtatGraphheme,
  type GraphemeId,
} from "../moteur";

export interface StatistiquesGraphème extends EtatGraphheme {
  ok: number;
  indice: number;
  pasTrouve: number;
}

export interface DonneesApplication {
  appris: GraphemeId[];
  courant: GraphemeId | null;
  graphèmes: Record<GraphemeId, StatistiquesGraphème>;
  dessins: Record<GraphemeId, string>;
  depuis: string;
  mondesOuverts: Record<number, boolean>;
  niveauxOuverts: Record<GraphemeId, boolean>;
}

export interface SauvegardeApplication {
  application: "copains-des-lettres";
  version: 1;
  donnees: DonneesApplication;
}

export interface SauvegardeV2 {
  stats: Record<string, {
    score?: number;
    ok?: number;
    ind?: number;
    ko?: number;
  }>;
  connues: string[];
  courante: string | null;
  depuis: string;
  dessins: Record<string, string>;
  jours: Record<string, string[]>;
}

const nomBase = "copains-des-lettres";
const nomMagasin = "application";
const cleEtat = "etat";

export function etatInitial(): DonneesApplication {
  const appris = acquisDepart();
  const graphèmes = Object.fromEntries(
    Object.entries(acquérirGraphèmes(appris)).map(([grapheme, etat]) => [
      grapheme,
      { ...etat, score: 3, ok: 0, indice: 0, pasTrouve: 0 },
    ]),
  );
  const courant = lettreDuJourDepart();
  graphèmes[courant] = {
    score: 0,
    ok: 0,
    indice: 0,
    pasTrouve: 0,
  };
  const progression = calculerProgression(contenu.mondes, graphèmes);
  return {
    appris,
    courant,
    graphèmes,
    dessins: {},
    depuis: aujourdHui(),
    mondesOuverts: progression.mondesOuverts,
    niveauxOuverts: progression.niveauxOuverts,
  };
}

function aujourdHui(): string {
  return new Date().toISOString().slice(0, 10);
}

function estEntierNonNegatif(valeur: unknown): valeur is number {
  return typeof valeur === "number" && Number.isInteger(valeur) && valeur >= 0;
}

function estGrapheme(valeur: unknown): valeur is GraphemeId {
  return typeof valeur === "string" && Boolean(contenu.graphemes[valeur]);
}

function estDonneesApplication(valeur: unknown): valeur is DonneesApplication {
  if (!valeur || typeof valeur !== "object") return false;
  const donnees = valeur as Partial<DonneesApplication>;
  if (!Array.isArray(donnees.appris) || !donnees.appris.every(estGrapheme)) return false;
  if (donnees.courant !== null && !estGrapheme(donnees.courant)) return false;
  if (!donnees.graphèmes || typeof donnees.graphèmes !== "object") return false;
  if (!donnees.dessins || typeof donnees.dessins !== "object") return false;
  if (typeof donnees.depuis !== "string") return false;
  if (donnees.mondesOuverts !== undefined && (
    !donnees.mondesOuverts || typeof donnees.mondesOuverts !== "object"
  )) return false;
  if (donnees.niveauxOuverts !== undefined && (
    !donnees.niveauxOuverts || typeof donnees.niveauxOuverts !== "object"
  )) return false;
  for (const [id, etat] of Object.entries(donnees.graphèmes)) {
    if (!estGrapheme(id) || !etat || typeof etat !== "object") return false;
    if (!estEntierNonNegatif(etat.score) || etat.score > 5) return false;
    if (!estEntierNonNegatif(etat.ok) || !estEntierNonNegatif(etat.indice) ||
      !estEntierNonNegatif(etat.pasTrouve)) return false;
  }
  for (const [id, dessin] of Object.entries(donnees.dessins)) {
    if (!estGrapheme(id) || typeof dessin !== "string") return false;
  }
  return true;
}

export function creerSauvegarde(donnees: DonneesApplication): SauvegardeApplication {
  return {
    application: "copains-des-lettres",
    version: 1,
    donnees,
  };
}

export function exporterEtatJson(donnees: DonneesApplication): string {
  return JSON.stringify(creerSauvegarde(donnees), null, 2);
}

export function importerEtatJson(texte: string): DonneesApplication {
  let objet: unknown;
  try {
    objet = JSON.parse(texte);
  } catch {
    throw new Error("Ce fichier n’est pas un fichier JSON valide.");
  }
  if (!objet || typeof objet !== "object") {
    throw new Error("Ce fichier de sauvegarde est invalide.");
  }
  const enveloppe = objet as Partial<SauvegardeApplication>;
  if (enveloppe.application !== "copains-des-lettres") {
    throw new Error("Ce fichier ne vient pas de l’application Copains des lettres.");
  }
  if (enveloppe.version !== 1) {
    throw new Error("Cette version de sauvegarde est inconnue.");
  }
  if (!estDonneesApplication(enveloppe.donnees)) {
    throw new Error("Le contenu de la sauvegarde est invalide.");
  }
  const progression = calculerProgression(contenu.mondes, enveloppe.donnees.graphèmes);
  return {
    ...enveloppe.donnees,
    mondesOuverts: enveloppe.donnees.mondesOuverts ?? progression.mondesOuverts,
    niveauxOuverts: enveloppe.donnees.niveauxOuverts ?? progression.niveauxOuverts,
  };
}

export function importerSauvegardeV2(v2: unknown): DonneesApplication {
  if (!v2 || typeof v2 !== "object") {
    throw new Error("La sauvegarde ancienne est invalide.");
  }
  const ancienne = v2 as Partial<SauvegardeV2>;
  if (
    !ancienne.stats || typeof ancienne.stats !== "object" ||
    !Array.isArray(ancienne.connues) ||
    !ancienne.connues.every(estGrapheme) ||
    (ancienne.courante !== null && !estGrapheme(ancienne.courante)) ||
    !ancienne.dessins || typeof ancienne.dessins !== "object" ||
    !ancienne.jours || typeof ancienne.jours !== "object"
  ) {
    throw new Error("La sauvegarde ancienne est incomplète ou invalide.");
  }

  const connues = [...new Set(ancienne.connues)];
  const graphèmesAcquis = acquérirGraphèmes(connues);
  const graphèmes: Record<GraphemeId, StatistiquesGraphème> = {};
  for (const [id, valeur] of Object.entries(ancienne.stats)) {
    if (!estGrapheme(id) || !valeur || typeof valeur !== "object") continue;
    const stat = valeur as NonNullable<SauvegardeV2["stats"][string]>;
    const score = typeof stat.score === "number"
      ? Math.max(0, Math.min(5, Math.trunc(stat.score)))
      : 0;
    const ok = typeof stat.ok === "number" ? Math.max(0, Math.trunc(stat.ok)) : 0;
    const indice = typeof stat.ind === "number" ? Math.max(0, Math.trunc(stat.ind)) : 0;
    const pasTrouve = typeof stat.ko === "number" ? Math.max(0, Math.trunc(stat.ko)) : 0;
    const jours = Array.isArray(ancienne.jours[id])
      ? ancienne.jours[id].filter((jour): jour is string => typeof jour === "string")
      : [];
    graphèmes[id] = {
      ...(graphèmesAcquis[id] ?? {}),
      score,
      ok,
      indice,
      pasTrouve,
      joursReussisTouteSeule: jours,
    };
  }
  for (const id of connues) {
    if (!graphèmes[id]) {
      graphèmes[id] = {
        ...graphèmesAcquis[id],
        score: 3,
        ok: 0,
        indice: 0,
        pasTrouve: 0,
      };
    } else {
      graphèmes[id] = {
        ...graphèmes[id],
        ...graphèmesAcquis[id],
        score: 3,
      };
    }
  }

  const dessins: Record<GraphemeId, string> = {};
  for (const [id, dessin] of Object.entries(ancienne.dessins)) {
    if (estGrapheme(id) && typeof dessin === "string") dessins[id] = dessin;
  }

  const progression = calculerProgression(contenu.mondes, graphèmes);
  return {
    appris: connues,
    courant: ancienne.courante ?? null,
    graphèmes,
    dessins,
    depuis: typeof ancienne.depuis === "string" ? ancienne.depuis : aujourdHui(),
    mondesOuverts: progression.mondesOuverts,
    niveauxOuverts: progression.niveauxOuverts,
  };
}

function ouvrirBase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("Le stockage local n’est pas disponible."));
  }

  return new Promise((resolve, reject) => {
    const demande = indexedDB.open(nomBase, 1);
    demande.onupgradeneeded = () => {
      demande.result.createObjectStore(nomMagasin);
    };
    demande.onsuccess = () => resolve(demande.result);
    demande.onerror = () =>
      reject(demande.error ?? new Error("Impossible d’ouvrir le stockage local."));
    demande.onblocked = () =>
      reject(new Error("Le stockage local est bloqué par un autre écran."));
  });
}

export async function chargerEtat(): Promise<DonneesApplication | null> {
  const base = await ouvrirBase();
  return new Promise((resolve, reject) => {
    const transaction = base.transaction(nomMagasin, "readonly");
    const demande = transaction.objectStore(nomMagasin).get(cleEtat);
    demande.onsuccess = () => resolve((demande.result as DonneesApplication) ?? null);
    demande.onerror = () =>
      reject(demande.error ?? new Error("Impossible de lire le stockage local."));
    transaction.oncomplete = () => base.close();
    transaction.onerror = () => {
      base.close();
      reject(transaction.error ?? new Error("Impossible de lire le stockage local."));
    };
    transaction.onabort = () => {
      base.close();
      reject(transaction.error ?? new Error("La lecture locale a été interrompue."));
    };
  });
}

export async function sauvegarderEtat(etat: DonneesApplication): Promise<void> {
  const base = await ouvrirBase();
  return new Promise((resolve, reject) => {
    const transaction = base.transaction(nomMagasin, "readwrite");
    transaction.objectStore(nomMagasin).put(etat, cleEtat);
    transaction.oncomplete = () => {
      base.close();
      resolve();
    };
    transaction.onerror = () => {
      base.close();
      reject(transaction.error ?? new Error("Impossible d’enregistrer le stockage local."));
    };
    transaction.onabort = () => {
      base.close();
      reject(transaction.error ?? new Error("L’enregistrement local a été interrompu."));
    };
  });
}
