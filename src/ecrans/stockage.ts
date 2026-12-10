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
  mondesOuverts: Record<number, boolean>;
  niveauxOuverts: Record<GraphemeId, boolean>;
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
