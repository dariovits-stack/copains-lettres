import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  chasseReussie,
  chassesAuSon,
  choixPairePiegeReussi,
  contenu,
  calculerProgression,
  etoilesGraphème,
  graphèmesDeSyllabe,
  marquerChasseReussie,
  marquerLecture,
  mettreAJourEtoile1,
  miseAJourRevision,
  motsLisibles,
  motsLisiblesAvecGraphème,
  preparerSeanceDuJour,
  presentationMot,
  pairesPiegesLisibles,
  revisionsLibres,
  syllabesLisibles,
  validationVerte,
  validerGraphèmeParParent,
  type ChasseAuSon,
  type GraphemeId,
  type MotPourLecture,
  type PairePiege,
  type ResultatValidationParent,
} from "./moteur";
import Dessin from "./ecrans/Dessin";
import Personnage from "./ecrans/Personnage";
import {
  chargerEtat,
  etatInitial,
  exporterEtatJson,
  importerEtatJson,
  importerSauvegardeV2,
  sauvegarderEtat,
  type DonneesApplication,
  type StatistiquesGraphème,
} from "./ecrans/stockage";
import { Capacitor } from "@capacitor/core";

type Ecran =
  | "accueil"
  | "seance"
  | "revision"
  | "syllabes"
  | "chasse"
  | "paires"
  | "album"
  | "parent"
  | "mondes"
  | "niveaux";
type Resultat = "toute seule" | "avec l'indice" | "pas trouvé";
type ContexteReponse = "revision" | "seance";

interface Seance {
  etape: 1 | 2 | 3 | 4;
  sousEtape: 0 | 1 | 2;
  revisions: GraphemeId[];
  indexRevision: number;
  indice: boolean;
  reussitesRevision: number;
  syllabes: string[];
  indexSyllabe: number;
  mots: MotPourLecture[];
  indexMot: number;
  partieLecture: "syllabes" | "mots";
}

interface RevisionLibre {
  lettres: GraphemeId[];
  index: number;
  indice: boolean;
  resultats: Resultat[];
}

interface EtatChasse {
  son: GraphemeId;
  mots: ChasseAuSon[];
  index: number;
  selection: number[];
  motReussi: boolean;
  terminee: boolean;
}

interface EtatPaires {
  paires: PairePiege[];
  index: number;
  phase: "parent" | "enfant" | "resultat" | "terminee";
  motLu: string | null;
  erreur: boolean;
}

function messageErreur(erreur: unknown): string {
  return erreur instanceof Error ? erreur.message : "Une erreur inattendue est survenue.";
}

function aujourdHui(): string {
  return new Date().toISOString().slice(0, 10);
}

function etatVide(): StatistiquesGraphème {
  return { score: 0, ok: 0, indice: 0, pasTrouve: 0 };
}

function mettreAJourProgression(
  donnees: DonneesApplication,
): DonneesApplication {
  const validationParent = Object.fromEntries(
    Object.entries(donnees.graphèmes).map(([id, etat]) => [
      id,
      etat.valideParParent === true,
    ]),
  );
  const progression = calculerProgression(
    contenu.mondes,
    donnees.graphèmes,
    validationParent,
    donnees.niveauxOuverts,
    donnees.mondesOuverts,
  );
  return {
    ...donnees,
    niveauxOuverts: progression.niveauxOuverts,
    mondesOuverts: progression.mondesOuverts,
  };
}

function BoutonsReponse({
  onReponse,
}: {
  onReponse: (resultat: Resultat) => void;
}) {
  return (
    <div className="boutons">
      <button className="btn vert" onClick={() => onReponse("toute seule")}>
        Trouvé
        <small>Toute seule</small>
      </button>
      <button className="btn orange" onClick={() => onReponse("avec l'indice")}>
        Trouvé
        <small>Avec l'indice</small>
      </button>
      <button className="btn rouge" onClick={() => onReponse("pas trouvé")}>
        Pas trouvé
        <small>On la revoit</small>
      </button>
    </div>
  );
}

function IndicateurEtapes({ etape }: { etape: 1 | 2 | 3 }) {
  return (
    <div className="etapes" aria-label={`Étape ${etape} sur 3`}>
      {[1, 2, 3].map((nombre) => (
        <span
          key={nombre}
          className={nombre <= etape ? "on" : ""}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

function AfficherEtoiles({
  grapheme,
  etat,
}: {
  grapheme: GraphemeId;
  etat: StatistiquesGraphème;
}) {
  const etoiles = etoilesGraphème(grapheme, etat);
  return (
    <span className="etoiles" aria-label={`${etoiles.nombre} étoiles`}>
      {[1, 2, 3].map((numero) => {
        const allumee = etoiles[numero as 1 | 2 | 3];
        const ternie = numero === 1 && etoiles.ternie;
        return (
          <span
            key={numero}
            className={ternie ? "ternie" : allumee ? "allumee" : ""}
            aria-hidden="true"
          >
            {allumee ? "★" : "☆"}
          </span>
        );
      })}
    </span>
  );
}

function MotAffiche({
  mot,
  sonDuJour,
  etatDuJour,
}: {
  mot: MotPourLecture;
  sonDuJour: GraphemeId;
  etatDuJour: StatistiquesGraphème;
}) {
  const presentation = presentationMot(mot.mot, sonDuJour, etatDuJour);
  return (
    <p className="mot" aria-label={mot.mot}>
      {presentation.syllabes.map(({ graphèmes }, indexSyllabe) => (
        <span className="mot-syllabe" key={`${indexSyllabe}-${mot.mot}`}>
          {graphèmes.map((graphème, indexGraphème) => (
            <span
              className={[
                "mot-graphème",
                graphème.compose ? "graphème-compose" : "",
                graphème.muet ? "lettre-muette" : "",
                graphème.couleur === "vive" ? "son-vif" : "",
              ].filter(Boolean).join(" ")}
              key={`${graphème.id}-${indexGraphème}`}
            >
              {graphème.ecrit}
            </span>
          ))}
        </span>
      ))}
    </p>
  );
}

function MotChasseAffiche({
  chasse,
  selection,
  bloque,
  onChoisir,
}: {
  chasse: ChasseAuSon;
  selection: readonly number[];
  bloque: boolean;
  onChoisir: (index: number) => void;
}) {
  return (
    <div className="mot chasse-mot" aria-label={chasse.mot}>
      {chasse.syllabes.map(({ graphèmes }, indexSyllabe) => (
        <span className="mot-syllabe" key={`${indexSyllabe}-${chasse.mot}`}>
          {graphèmes.map((graphème, indexGraphème) => (
            <span
              className={[
                "mot-graphème",
                graphème.ecrit.length > 1 ? "graphème-compose" : "",
                graphème.muet ? "lettre-muette" : "",
              ].filter(Boolean).join(" ")}
              key={`${graphème.id}-${indexGraphème}`}
            >
              {graphème.indexLettres.map((indexLettre) => {
                const lettre = chasse.lettres[indexLettre];
                const choisie = selection.includes(indexLettre);
                return (
                  <button
                    className={`lettre-chasse${choisie && !lettre.cible ? " fausse" : ""}`}
                    key={indexLettre}
                    type="button"
                    aria-label={`Lettre ${lettre.lettre}`}
                    aria-pressed={choisie}
                    disabled={bloque}
                    onClick={() => onChoisir(indexLettre)}
                  >
                    {lettre.lettre}
                  </button>
                );
              })}
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}

function SyllabeAffichee({
  syllabe,
  graphèmes,
}: {
  syllabe: string;
  graphèmes: GraphemeId[];
}) {
  const [premier, second] = graphèmes;
  return (
    <>
      <div className="rencontre">
        <Personnage grapheme={premier} petit />
        {second ? <span className="plus">+</span> : null}
        {second ? <Personnage grapheme={second} petit /> : null}
      </div>
      <p className="mot">{syllabe}</p>
    </>
  );
}

export default function App() {
  const [ecran, setEcran] = useState<Ecran>("accueil");
  const [donnees, setDonnees] = useState<DonneesApplication>(etatInitial);
  const [stockagePret, setStockagePret] = useState(false);
  const [erreurStockage, setErreurStockage] = useState<string | null>(null);
  const [seance, setSeance] = useState<Seance | null>(null);
  const [revision, setRevision] = useState<RevisionLibre | null>(null);
  const [chasse, setChasse] = useState<EtatChasse | null>(null);
  const [paires, setPaires] = useState<EtatPaires | null>(null);
  const [indexSyllabeLibre, setIndexSyllabeLibre] = useState(0);
  const [indexMotLibre, setIndexMotLibre] = useState(0);
  const [ongletLibre, setOngletLibre] = useState<"syllabes" | "mots">("syllabes");
  const [personnageAlbum, setPersonnageAlbum] = useState<GraphemeId | null>(null);
  const [dessinAlbum, setDessinAlbum] = useState(false);
  const [confirmationImport, setConfirmationImport] = useState<DonneesApplication | null>(null);
  const [messageSauvegarde, setMessageSauvegarde] = useState<string | null>(null);
  const [progressionAppui, setProgressionAppui] = useState(0);
  const inputSauvegardeRef: RefObject<HTMLInputElement | null> = useRef(null);
  const timerConfirmation = useRef<number | null>(null);
  const intervalConfirmation = useRef<number | null>(null);
  const [mondeSelectionne, setMondeSelectionne] = useState(1);
  const [indiceParent, setIndiceParent] = useState(false);
  const [messageParent, setMessageParent] = useState<string | null>(null);
  const canvasRef: RefObject<HTMLCanvasElement | null> = useRef(null);
  const minuteurParentRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appuiLongParentRef = useRef(false);

  const signalerErreurDessin = useCallback((message: string) => {
    setErreurStockage(message);
  }, []);

  useEffect(() => {
    let actif = true;
    void chargerEtat()
      .then((sauvegarde) => {
        if (!actif) return;
        if (sauvegarde) {
          setDonnees(
            mettreAJourProgression({ ...etatInitial(), ...sauvegarde }),
          );
        }
        setStockagePret(true);
      })
      .catch((erreur: unknown) => {
        if (!actif) return;
        setErreurStockage(`La progression ne peut pas être chargée : ${messageErreur(erreur)}`);
      });
    return () => {
      actif = false;
    };
  }, []);

  useEffect(
    () => () => {
      if (minuteurParentRef.current !== null) {
        clearTimeout(minuteurParentRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (!stockagePret) return;
    void sauvegarderEtat(donnees)
      .then(() => setErreurStockage(null))
      .catch((erreur: unknown) => {
        setErreurStockage(`La progression ne peut pas être enregistrée : ${messageErreur(erreur)}`);
      });
  }, [donnees, stockagePret]);

  const graphèmesConnus = useMemo(
    () => [...donnees.appris, ...(donnees.courant ? [donnees.courant] : [])],
    [donnees.appris, donnees.courant],
  );
  const graphemePourLecture =
    donnees.courant ?? donnees.appris[0] ?? "";
  const syllabesCourantes = useMemo(
    () => syllabesLisibles(graphèmesConnus),
    [graphèmesConnus],
  );
  const motsCourants = useMemo(
    () => motsLisibles(donnees.appris, donnees.courant ?? ""),
    [donnees.appris, donnees.courant],
  );
  const progression = useMemo(() => {
    const validationParent = Object.fromEntries(
      Object.entries(donnees.graphèmes).map(([id, etat]) => [
        id,
        etat.valideParParent === true,
      ]),
    );
    return calculerProgression(
      contenu.mondes,
      donnees.graphèmes,
      validationParent,
      donnees.niveauxOuverts,
      donnees.mondesOuverts,
    );
  }, [
    donnees.graphèmes,
    donnees.mondesOuverts,
    donnees.niveauxOuverts,
  ]);
  const validationProposee = useMemo<ResultatValidationParent | null>(
    () =>
      donnees.courant
        ? validerGraphèmeParParent(
            donnees.courant,
            donnees.appris,
            donnees.graphèmes,
            donnees.niveauxOuverts,
            donnees.mondesOuverts,
          )
        : null,
    [
      donnees.appris,
      donnees.courant,
      donnees.graphèmes,
      donnees.mondesOuverts,
      donnees.niveauxOuverts,
    ],
  );

  function noterReponse(
    grapheme: GraphemeId,
    resultat: Resultat,
    contexte: ContexteReponse,
  ) {
    setDonnees((precedentes) => {
      const avant = precedentes.graphèmes[grapheme] ?? etatVide();
      const apresScore = miseAJourRevision(avant, resultat);
      const apresEtoile = mettreAJourEtoile1(
        apresScore,
        resultat,
        resultat === "toute seule" ? aujourdHui() : undefined,
        contexte,
      );
      const compteurs = {
        ok: avant.ok + (resultat === "toute seule" ? 1 : 0),
        indice: avant.indice + (resultat === "avec l'indice" ? 1 : 0),
        pasTrouve: avant.pasTrouve + (resultat === "pas trouvé" ? 1 : 0),
      };
      return mettreAJourProgression({
        ...precedentes,
        graphèmes: {
          ...precedentes.graphèmes,
          [grapheme]: { ...apresEtoile, ...compteurs },
        },
      });
    });
  }

  function noterLecture(
    type: "syllabesLues" | "motsLus",
    graphèmes: readonly GraphemeId[] = graphemePourLecture
      ? [graphemePourLecture]
      : [],
  ) {
    if (graphèmes.length === 0) return;
    setDonnees((precedentes) => {
      const apresMoteur = marquerLecture(
        precedentes.graphèmes,
        graphèmes,
        type,
      );
      const suivants = { ...precedentes.graphèmes };
      for (const grapheme of new Set(graphèmes)) {
        const etat = apresMoteur[grapheme];
        if (!etat) continue;
        suivants[grapheme] = {
          ...(precedentes.graphèmes[grapheme] ?? etatVide()),
          ...etat,
        };
      }
      return mettreAJourProgression({
        ...precedentes,
        graphèmes: suivants,
      });
    });
  }

  function demarrerSeance() {
    const grapheme = donnees.courant;
    if (!grapheme) return;
    const preparation = preparerSeanceDuJour(
      donnees.appris,
      grapheme,
      donnees.graphèmes,
    );
    setSeance({
      etape: 1,
      sousEtape: 0,
      revisions: preparation.revisions,
      indexRevision: 0,
      indice: false,
      reussitesRevision: 0,
      syllabes: preparation.syllabes,
      indexSyllabe: 0,
      mots: preparation.mots,
      indexMot: 0,
      partieLecture: preparation.syllabes.length > 0 ? "syllabes" : "mots",
    });
    setEcran("seance");
  }

  function demarrerRevision() {
    setRevision({
      lettres: revisionsLibres(graphèmesConnus, donnees.graphèmes),
      index: 0,
      indice: false,
      resultats: [],
    });
    setEcran("revision");
  }

  function demarrerChasse() {
    const son = donnees.courant ?? donnees.appris[0] ?? "";
    if (!son) return;
    setChasse({
      son,
      mots: chassesAuSon(donnees.appris, son),
      index: 0,
      selection: [],
      motReussi: false,
      terminee: false,
    });
    setEcran("chasse");
  }

  function choisirLettreChasse(index: number) {
    if (!chasse || chasse.terminee || chasse.motReussi) return;
    const selection = chasse.selection.includes(index)
      ? chasse.selection.filter((lettre) => lettre !== index)
      : [...chasse.selection, index];
    const mot = chasse.mots[chasse.index];
    if (mot && chasseReussie(mot, selection)) {
      setDonnees((precedentes) => mettreAJourProgression({
        ...precedentes,
        graphèmes: {
          ...precedentes.graphèmes,
          [chasse.son]: marquerChasseReussie(
            precedentes.graphèmes[chasse.son] ?? etatVide(),
          ),
        },
      }));
    }
    setChasse({ ...chasse, selection, motReussi: Boolean(mot && chasseReussie(mot, selection)) });
  }

  function suivantChasse() {
    if (!chasse || !chasse.motReussi) return;
    if (chasse.index + 1 >= chasse.mots.length) {
      setChasse({ ...chasse, terminee: true });
      return;
    }
    setChasse({
      ...chasse,
      index: chasse.index + 1,
      selection: [],
      motReussi: false,
    });
  }

  function demarrerPaires() {
    setPaires({
      paires: pairesPiegesLisibles(donnees.appris),
      index: 0,
      phase: "parent",
      motLu: null,
      erreur: false,
    });
    setEcran("paires");
  }

  function choisirMotPaire(mot: string) {
    if (!paires) return;
    if (paires.phase === "parent") {
      setPaires({ ...paires, phase: "enfant", motLu: mot, erreur: false });
      return;
    }
    const paire = paires.paires[paires.index];
    if (
      paire &&
      paires.motLu &&
      choixPairePiegeReussi(paire, paires.motLu, mot)
    ) {
      setPaires({ ...paires, phase: "resultat", erreur: false });
      return;
    }
    setPaires({ ...paires, erreur: true });
  }

  function suivantePaire() {
    if (!paires) return;
    if (paires.index + 1 >= paires.paires.length) {
      setPaires({ ...paires, phase: "terminee" });
      return;
    }
    setPaires({
      ...paires,
      index: paires.index + 1,
      phase: "parent",
      motLu: null,
      erreur: false,
    });
  }

  function repondreEnSeance(resultat: Resultat) {
    if (!seance) return;
    const grapheme = seance.revisions[seance.indexRevision];
    if (!grapheme) {
      setSeance({ ...seance, etape: 2, sousEtape: 0 });
      return;
    }
    noterReponse(grapheme, resultat, "seance");
    const suivant = seance.indexRevision + 1;
    setSeance({
      ...seance,
      indexRevision: suivant,
      indice: false,
      reussitesRevision:
        seance.reussitesRevision + (resultat === "toute seule" ? 1 : 0),
      ...(suivant >= seance.revisions.length ? { etape: 2 as const, sousEtape: 0 as const } : {}),
    });
  }

  function repondreEnRevision(resultat: Resultat) {
    if (!revision) return;
    const grapheme = revision.lettres[revision.index];
    if (!grapheme) return;
    noterReponse(grapheme, resultat, "revision");
    setRevision({
      ...revision,
      index: revision.index + 1,
      indice: false,
      resultats: [...revision.resultats, resultat],
    });
  }

  function sauvegarderDessin(apresSauvegarde: () => void) {
    const canvas = canvasRef.current;
    if (!canvas) {
      setErreurStockage("La zone de dessin n’est pas disponible.");
      return;
    }

    try {
      const miniature = document.createElement("canvas");
      miniature.width = 320;
      miniature.height = 320;
      const contexte = miniature.getContext("2d");
      if (!contexte) {
        setErreurStockage("Le dessin n’a pas pu être préparé pour son enregistrement.");
        return;
      }
      contexte.drawImage(canvas, 0, 0, miniature.width, miniature.height);
      const dessin = miniature.toDataURL("image/jpeg", 0.7);
      const grapheme =
        ecran === "seance" && seance
          ? donnees.courant
          : ecran === "album" && dessinAlbum
            ? personnageAlbum
            : null;
      if (!grapheme) {
        setErreurStockage("Aucun personnage n’est associé à ce dessin.");
        return;
      }
      setDonnees((precedentes) => ({
        ...precedentes,
        dessins: { ...precedentes.dessins, [grapheme]: dessin },
      }));
      apresSauvegarde();
    } catch (erreur: unknown) {
      setErreurStockage(`Le dessin n’a pas pu être enregistré : ${messageErreur(erreur)}`);
    }
  }

  function enregistrerLecture() {
    if (!seance) return;
    if (seance.partieLecture === "syllabes") {
      noterLecture("syllabesLues");
      const indexSyllabe = seance.indexSyllabe + 1;
      setSeance({
        ...seance,
        indexSyllabe,
        ...(indexSyllabe >= seance.syllabes.length
          ? { partieLecture: "mots" as const }
          : {}),
      });
      return;
    }
    setSeance({ ...seance, indexMot: seance.indexMot + 1 });
    noterLecture("motsLus");
  }

  function passerLecture() {
    if (!seance) return;
    if (seance.partieLecture === "syllabes") {
      const indexSyllabe = seance.indexSyllabe + 1;
      setSeance({
        ...seance,
        indexSyllabe,
        ...(indexSyllabe >= seance.syllabes.length
          ? { partieLecture: "mots" as const }
          : {}),
      });
    } else {
      setSeance({ ...seance, indexMot: seance.indexMot + 1 });
    }
  }

  function terminerSeance() {
    if (seance) setSeance({ ...seance, etape: 4 });
  }

  function validerLettre() {
    const grapheme = donnees.courant;
    if (!grapheme) {
      return;
    }
    const resultat = validerGraphèmeParParent(
      grapheme,
      donnees.appris,
      donnees.graphèmes,
      donnees.niveauxOuverts,
      donnees.mondesOuverts,
    );
    if (!resultat.ok) {
      setMessageParent(
        resultat.raison === "sans-lettre-du-jour"
          ? "Cette validation attend l'ouverture d'une prochaine lettre."
          : "Cette lettre ne peut pas être validée pour le moment.",
      );
      return;
    }
    setDonnees({
      ...donnees,
      appris: resultat.appris,
      courant: resultat.lettreDuJour,
      graphèmes: Object.fromEntries(
        Object.entries(resultat.graphèmes).map(([id, etat]) => [
          id,
          { ...(donnees.graphèmes[id] ?? etatVide()), ...etat },
        ]),
      ),
      niveauxOuverts: resultat.niveauxOuverts,
      mondesOuverts: resultat.mondesOuverts,
    });
    setMessageParent(null);
    setEcran("accueil");
  }

  function commencerAppuiParent() {
    if (minuteurParentRef.current !== null) {
      clearTimeout(minuteurParentRef.current);
    }
    appuiLongParentRef.current = false;
    minuteurParentRef.current = setTimeout(() => {
      appuiLongParentRef.current = true;
      setIndiceParent(false);
      setMessageParent(null);
      setEcran("parent");
    }, 2000);
  }

  function terminerAppuiParent() {
    if (minuteurParentRef.current !== null) {
      clearTimeout(minuteurParentRef.current);
      minuteurParentRef.current = null;
    }
  }

  function cliquerLienParent() {
    if (appuiLongParentRef.current) {
      appuiLongParentRef.current = false;
      return;
    }
    setIndiceParent(true);
  }

  function choisirLettreDuJour(grapheme: GraphemeId) {
    if (
      !progression.graphèmesOuverts.includes(grapheme) ||
      donnees.appris.includes(grapheme)
    ) {
      return;
    }
    setDonnees({ ...donnees, courant: grapheme });
    setMessageParent(null);
    setEcran("accueil");
  }

  function revenirDepuisEcran() {
    setEcran(ecran === "niveaux" ? "mondes" : "accueil");
  }

  function remiseAZero() {
    if (!window.confirm("Effacer les résultats et les dessins ?")) return;
    setDonnees(etatInitial());
    setSeance(null);
    setRevision(null);
    setPersonnageAlbum(null);
    setDessinAlbum(false);
    setEcran("accueil");
  }

  async function exporterSauvegarde() {
    const texte = exporterEtatJson(donnees);
    try {
      if (Capacitor.isNativePlatform()) {
        const { Filesystem, Directory, Encoding } = await import("@capacitor/filesystem");
        const { Share } = await import("@capacitor/share");
        const fichier = await Filesystem.writeFile({
          path: `copains-des-lettres-${aujourdHui()}.json`,
          data: texte,
          directory: Directory.Cache,
          encoding: Encoding.UTF8,
        });
        await Share.share({
          title: "Sauvegarde Copains des lettres",
          text: "Sauvegarde complète de la progression",
          url: fichier.uri,
        });
      } else {
        const blob = new Blob([texte], { type: "application/json;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const lien = document.createElement("a");
        lien.href = url;
        lien.download = `copains-des-lettres-${aujourdHui()}.json`;
        lien.click();
        URL.revokeObjectURL(url);
      }
      setMessageSauvegarde("La sauvegarde a été exportée.");
      setErreurStockage(null);
    } catch (erreur: unknown) {
      setErreurStockage(`La sauvegarde n’a pas pu être exportée : ${messageErreur(erreur)}`);
    }
  }

  async function lireFichierSauvegarde(fichier: File) {
    try {
      const texte = await fichier.text();
      const candidate = importerEtatJson(texte);
      setMessageSauvegarde(null);
      setConfirmationImport(candidate);
    } catch (erreur: unknown) {
      setMessageSauvegarde(messageErreur(erreur));
    }
  }

  function importerSauvegardeAncienne() {
    try {
      const texte = window.localStorage.getItem("copains-lettres-v2");
      if (!texte) {
        setMessageSauvegarde("Aucune sauvegarde de l’ancienne application n’a été trouvée.");
        return;
      }
      let ancienne: unknown;
      try {
        ancienne = JSON.parse(texte);
      } catch {
        setMessageSauvegarde("La sauvegarde ancienne n’est pas un fichier JSON valide.");
        return;
      }
      const candidate = importerSauvegardeV2(ancienne);
      setMessageSauvegarde(null);
      setConfirmationImport(candidate);
    } catch (erreur: unknown) {
      setMessageSauvegarde(messageErreur(erreur));
    }
  }

  function confirmerImport() {
    if (!confirmationImport) return;
    setDonnees(mettreAJourProgression(confirmationImport));
    setConfirmationImport(null);
    setMessageSauvegarde("La sauvegarde a été importée.");
    setSeance(null);
    setRevision(null);
  }

  function commencerAppuiConfirmation() {
    if (intervalConfirmation.current !== null) return;
    const debut = Date.now();
    setProgressionAppui(0);
    intervalConfirmation.current = window.setInterval(() => {
      const progression = Math.min(100, ((Date.now() - debut) / 2000) * 100);
      setProgressionAppui(progression);
    }, 25);
    timerConfirmation.current = window.setTimeout(() => {
      if (intervalConfirmation.current !== null) {
        window.clearInterval(intervalConfirmation.current);
        intervalConfirmation.current = null;
      }
      setProgressionAppui(100);
      confirmerImport();
    }, 2000);
  }

  function finirAppuiConfirmation() {
    if (timerConfirmation.current !== null) {
      window.clearTimeout(timerConfirmation.current);
      timerConfirmation.current = null;
    }
    if (intervalConfirmation.current !== null) {
      window.clearInterval(intervalConfirmation.current);
      intervalConfirmation.current = null;
    }
    setProgressionAppui(0);
  }

  const graphemeCourant = donnees.courant;
  const dataCourante = graphemeCourant
    ? contenu.graphemes[graphemeCourant]
    : undefined;
  const mondeCourant = contenu.mondes.find(
    ({ id }) => id === mondeSelectionne,
  );
  const niveauxDuMonde = mondeCourant
    ? progression.niveaux.filter(({ grapheme }) =>
        (mondeCourant.graphemes ?? mondeCourant.graphèmes ?? []).includes(
          grapheme,
        ),
      )
    : [];
  const compteurSeance =
    seance?.etape === 1
      ? `${Math.min(seance.indexRevision + 1, seance.revisions.length)} / ${seance.revisions.length}`
      : seance?.etape === 3 && seance.partieLecture === "syllabes"
        ? `Syllabe ${seance.indexSyllabe + 1} / ${seance.syllabes.length}`
        : seance?.etape === 3
            ? `Mot ${Math.min(seance.indexMot + 1, seance.mots.length)} / ${seance.mots.length}`
          : "";

  const titres: Record<Exclude<Ecran, "accueil">, string> = {
    seance:
      seance?.etape === 1
        ? "1. On retrouve les copains"
        : seance?.etape === 2
          ? "2. Le nouveau copain"
          : seance?.etape === 3
            ? `3. On lit avec « ${graphemeCourant ?? ""} »`
            : "C'est fini !",
    revision: "Retrouver les copains",
    syllabes: "Syllabes et mots",
    chasse: "Chasse au son",
    paires: "Paires pièges",
    album: personnageAlbum
      ? contenu.graphemes[personnageAlbum]?.nom ?? "L'album"
      : "L'album",
    parent: "Suivi pour le parent",
    mondes: "Carte des mondes",
    niveaux:
      contenu.mondes.find(({ id }) => id === mondeSelectionne)?.nom ??
      "Niveaux",
  };

  return (
    <main className="app">
      <input
        ref={inputSauvegardeRef}
        className="sr-only"
        type="file"
        accept="application/json,.json"
        aria-label="Choisir un fichier de sauvegarde"
        onChange={(event) => {
          const fichier = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (fichier) void lireFichierSauvegarde(fichier);
        }}
      />
      {erreurStockage ? (
        <p className="erreur-stockage" role="alert">
          {erreurStockage}
        </p>
      ) : null}
      {messageSauvegarde ? (
        <p className="message-sauvegarde" role="status">
          {messageSauvegarde}
        </p>
      ) : null}

      {ecran === "accueil" ? (
        <section className="accueil">
          <h2 className="sr-only">Accueil</h2>
          <div className="titre">
            <h1>Les copains des lettres</h1>
            <p>Chaque lettre est un personnage. On le retrouve, on l'apprend, on lit avec lui.</p>
          </div>
          <nav className="tuiles" aria-label="Choisir un écran">
            {graphemeCourant ? (
              <button
                className="tuile phare"
                aria-label="Séance"
                onClick={demarrerSeance}
              >
                <Personnage grapheme={graphemeCourant} />
                <span className="txt">
                  <b>La séance du jour</b>
                  <span>
                    Révisions, le nouveau copain « {graphemeCourant} », puis des mots.
                    Environ 12 minutes.
                  </span>
                </span>
              </button>
            ) : (
              <div className="tuile phare tuile-finie">
                <span className="emoji" aria-hidden="true">🎉</span>
                <span className="txt">
                  <b>Bravo !</b>
                  <span>Tous les personnages ouverts ont été appris.</span>
                </span>
              </div>
            )}
            <button className="tuile" onClick={demarrerRevision}>
              <span className="emoji" aria-hidden="true">👋</span>
              <b>Retrouver les copains</b>
              <span>Dix lettres : celles qui hésitent reviennent plus souvent.</span>
            </button>
            <button
              className="tuile"
              onClick={() => {
                setOngletLibre("syllabes");
                setEcran("syllabes");
              }}
            >
              <span className="emoji" aria-hidden="true">🤝</span>
              <b>Syllabes et mots</b>
              <span>Deux personnages se rencontrent, puis de vrais mots à lire.</span>
            </button>
            <button className="tuile" onClick={demarrerChasse}>
              <span className="emoji" aria-hidden="true">🔎</span>
              <b>Chasse au son</b>
              <span>Touche les lettres qui font le son du jour.</span>
            </button>
            <button className="tuile" onClick={demarrerPaires}>
              <span className="emoji" aria-hidden="true">👂</span>
              <b>Paires pièges</b>
              <span>Écoute le parent et choisis le mot entendu.</span>
            </button>
            <button className="tuile" onClick={() => setEcran("album")}>
              <span className="emoji" aria-hidden="true">📖</span>
              <b>L'album</b>
              <span>Les personnages appris, leurs histoires et ses dessins.</span>
            </button>
            <button className="tuile" onClick={() => setEcran("mondes")}>
              <span className="emoji" aria-hidden="true">🗺️</span>
              <b>Carte des mondes</b>
              <span>Découvre les mondes, les niveaux et leurs étoiles.</span>
            </button>
          </nav>
          <button
            className="lien-parent"
            aria-label="Suivi pour le parent"
            onPointerDown={commencerAppuiParent}
            onPointerUp={terminerAppuiParent}
            onPointerCancel={terminerAppuiParent}
            onPointerLeave={terminerAppuiParent}
            onContextMenu={(event) => event.preventDefault()}
            onClick={cliquerLienParent}
          >
            Suivi pour le parent
          </button>
          {indiceParent ? (
            <p className="indice-parent" role="status">
              Appuie longtemps pendant 2 secondes
            </p>
          ) : null}
        </section>
      ) : (
        <>
          {ecran === "seance" ? <h1 className="sr-only">Séance</h1> : null}
          <header className="barre">
            <nav aria-label="Navigation">
              <button
                className="retour"
                aria-label={ecran === "niveaux" ? "Carte des mondes" : "Accueil"}
                onClick={revenirDepuisEcran}
              >
                ← <span className="sr-only">{ecran === "niveaux" ? "Carte des mondes" : "Accueil"}</span>
                <span aria-hidden="true">{ecran === "niveaux" ? "Mondes" : "Accueil"}</span>
              </button>
            </nav>
            <h2>{titres[ecran]}</h2>
            <span className="espace" />
            <span className="compteur">
              {ecran === "seance" ? compteurSeance : ""}
              {ecran === "chasse" && chasse && !chasse.terminee
                ? `${chasse.index + 1} / ${chasse.mots.length}`
                : ""}
              {ecran === "paires" &&
              paires &&
              paires.paires.length > 0 &&
              paires.phase !== "terminee"
                ? `${paires.index + 1} / ${paires.paires.length}`
                : ""}
              {ecran === "album" && !personnageAlbum
                ? `${graphèmesConnus.length} personnages`
                : ""}
            </span>
          </header>

          {ecran === "mondes" ? (
            <section className="contenu-ecran progression-ecran">
              <div className="carte-mondes" aria-label="Les quatre mondes">
                {contenu.mondes.map((monde) => {
                  const etatMonde = progression.mondes.find(
                    ({ mondeId }) => mondeId === monde.id,
                  );
                  const ouvert = etatMonde?.ouvert === true;
                  return (
                    <button
                      className={`carte-monde${ouvert ? "" : " monde-verrouille"}`}
                      key={monde.id}
                      disabled={!ouvert}
                      aria-label={`Monde ${monde.id}, ${monde.nom}, ${ouvert ? "ouvert" : "fermé"}, ${etatMonde?.etoiles ?? 0} étoiles sur ${etatMonde?.possibles ?? 0}`}
                      onClick={() => {
                        setMondeSelectionne(monde.id);
                        setEcran("niveaux");
                      }}
                    >
                      <span className="monde-numero">Monde {monde.id}</span>
                      <b>{monde.nom}</b>
                      <span className="monde-progression">
                        {ouvert ? "Ouvert" : "🔒 Fermé"}
                      </span>
                      <span className="monde-etoiles">
                        {etatMonde?.etoiles ?? 0} / {etatMonde?.possibles ?? 0} étoiles
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {ecran === "niveaux" && mondeCourant ? (
            <section className="contenu-ecran progression-ecran">
              <div className="niveaux" role="list" aria-label={`Niveaux de ${mondeCourant.nom}`}>
                {niveauxDuMonde.map(({ grapheme, ouvert }, index) => {
                  const data = contenu.graphemes[grapheme];
                  const etoiles = etoilesGraphème(
                    grapheme,
                    donnees.graphèmes[grapheme] ?? etatVide(),
                  );
                  const appris = donnees.appris.includes(grapheme);
                  return (
                    <article
                      className={`niveau${ouvert ? " niveau-ouvert" : " niveau-verrouille"}`}
                      key={grapheme}
                      role="listitem"
                      aria-label={`Niveau ${index + 1}, ${data?.ecrit ?? grapheme}, ${ouvert ? "ouvert" : "verrouillé"}, ${etoiles.nombre} étoiles`}
                    >
                      <span className="niveau-numero">
                        Niveau {index + 1}
                      </span>
                      <span className="niveau-lettre">
                        {data?.ecrit ?? grapheme}
                      </span>
                      <span className="niveau-statut">
                        {!ouvert ? "🔒" : appris ? "Appris" : "Ouvert"}
                      </span>
                      <AfficherEtoiles
                        grapheme={grapheme}
                        etat={donnees.graphèmes[grapheme] ?? etatVide()}
                      />
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}

          {ecran === "seance" && seance && graphemeCourant ? (
            <section className="contenu-ecran" aria-live="polite">
              {seance.etape === 1 ? (
                <>
                  <IndicateurEtapes etape={1} />
                  <div className="scene">
                    {seance.revisions.length === 0 ||
                    seance.indexRevision >= seance.revisions.length ? (
                      <div className="perso-boite">
                        <p className="perso-histoire">On passe au nouveau copain.</p>
                      </div>
                    ) : (() => {
                        const grapheme = seance.revisions[seance.indexRevision];
                        const data = contenu.graphemes[grapheme];
                        return seance.indice ? (
                          <div className="perso-boite">
                            <Personnage grapheme={grapheme} />
                            <p className="perso-nom">{data.nom}</p>
                            <p className="perso-histoire">{data.histoire}</p>
                          </div>
                        ) : (
                          <p className="lettre-geante">{data.ecrit}</p>
                        );
                      })()}
                  </div>
                  {seance.revisions.length === 0 ||
                  seance.indexRevision >= seance.revisions.length ? (
                    <div className="boutons une">
                      <button
                        className="btn bleu"
                        onClick={() => setSeance({ ...seance, etape: 2, sousEtape: 0 })}
                      >
                        Continuer
                      </button>
                    </div>
                  ) : (
                    <>
                      {!seance.indice ? (
                        <div className="boutons une rangee">
                          <button
                            className="btn clair"
                            onClick={() => setSeance({ ...seance, indice: true })}
                          >
                            Montrer le personnage
                          </button>
                        </div>
                      ) : null}
                      <BoutonsReponse onReponse={repondreEnSeance} />
                    </>
                  )}
                </>
              ) : null}

              {seance.etape === 2 ? (
                <>
                  <IndicateurEtapes etape={2} />
                  <div className="scene">
                    {seance.sousEtape === 0 ? (
                      <div className="perso-boite">
                        <Personnage grapheme={graphemeCourant} animation />
                        <p className="perso-nom">
                          {dataCourante?.nom} — « {dataCourante?.son} »
                        </p>
                        <p className="perso-histoire">{dataCourante?.histoire}</p>
                      </div>
                    ) : seance.sousEtape === 1 ? (
                      <div className="perso-boite">
                        <p className="lettre-geante">{dataCourante?.ecrit}</p>
                        <p className="perso-histoire">
                          <b>Le geste :</b> {dataCourante?.geste}
                        </p>
                        <p className="perso-histoire">
                          Faites-le tous les deux en disant « {dataCourante?.son} »,
                          trois fois de suite.
                        </p>
                      </div>
                    ) : (
                      <div className="dessin-zone">
                        <p className="perso-histoire">
                          Dessine {dataCourante?.nom} avec ton doigt.
                        </p>
                        <Dessin
                          canvasRef={canvasRef}
                          dessin={donnees.dessins[graphemeCourant]}
                          onError={signalerErreurDessin}
                        />
                      </div>
                    )}
                  </div>
                  {seance.sousEtape < 2 ? (
                    <div className="boutons une">
                      <button
                        className="btn bleu"
                        onClick={() =>
                          setSeance({
                            ...seance,
                            sousEtape: (seance.sousEtape + 1) as 1 | 2,
                          })
                        }
                      >
                        {seance.sousEtape === 0
                          ? "On fait le geste ensemble"
                          : "Maintenant, elle dessine"}
                      </button>
                    </div>
                  ) : (
                    <div className="boutons deux">
                      <button
                        className="btn vert"
                        onClick={() =>
                          sauvegarderDessin(() =>
                            setSeance({ ...seance, etape: 3 }),
                          )
                        }
                      >
                        Garder le dessin
                        <small>Il rejoint l'album</small>
                      </button>
                      <button
                        className="btn clair"
                        onClick={() => setSeance({ ...seance, etape: 3 })}
                      >
                        Passer
                        <small>On dessinera plus tard</small>
                      </button>
                    </div>
                  )}
                </>
              ) : null}

              {seance.etape === 3 ? (
                <>
                  <IndicateurEtapes etape={3} />
                  <div className="scene">
                    {seance.partieLecture === "syllabes" &&
                    seance.indexSyllabe < seance.syllabes.length ? (
                      <SyllabeAffichee
                        syllabe={seance.syllabes[seance.indexSyllabe]}
                        graphèmes={graphèmesDeSyllabe(
                          seance.syllabes[seance.indexSyllabe],
                          graphemeCourant,
                        )}
                      />
                    ) : seance.indexMot < seance.mots.length ? (
                      <MotAffiche
                        mot={seance.mots[seance.indexMot]}
                        sonDuJour={graphemeCourant ?? ""}
                        etatDuJour={
                          graphemeCourant
                            ? donnees.graphèmes[graphemeCourant] ?? etatVide()
                            : etatVide()
                        }
                      />
                    ) : seance.mots.length === 0 ? (
                      <p className="perso-histoire">
                        Encore un peu de patience : il faut quelques lettres de plus.
                      </p>
                    ) : (
                      <p className="perso-histoire">Bravo, les mots sont terminés !</p>
                    )}
                  </div>
                  {seance.partieLecture === "syllabes" &&
                  seance.indexSyllabe < seance.syllabes.length ? (
                    <div className="boutons deux">
                      <button className="btn vert" onClick={enregistrerLecture}>
                        Elle a lu !
                      </button>
                      <button className="btn clair" onClick={passerLecture}>
                        On passe
                      </button>
                    </div>
                  ) : seance.indexMot < seance.mots.length ? (
                    <div className="boutons deux">
                      <button className="btn vert" onClick={enregistrerLecture}>
                        Elle a lu !
                      </button>
                      <button className="btn clair" onClick={passerLecture}>
                        On passe
                      </button>
                    </div>
                  ) : (
                    <div className="boutons une">
                      <button className="btn bleu" onClick={terminerSeance}>
                        Terminer la séance
                      </button>
                    </div>
                  )}
                </>
              ) : null}

              {seance.etape === 4 ? (
                <>
                  <div className="scene fin">
                    <p className="gros">
                      {seance.reussitesRevision} / {seance.revisions.length}
                    </p>
                    <p>Lettres retrouvées toute seule</p>
                    <AfficherEtoiles
                      grapheme={graphemeCourant}
                      etat={donnees.graphèmes[graphemeCourant] ?? etatVide()}
                    />
                    <p className="perso-histoire">
                      Ta séance est terminée. Bravo !
                    </p>
                  </div>
                  <div className="boutons">
                    <button
                      className="btn bleu"
                      onClick={() => {
                        setSeance(null);
                        setEcran("accueil");
                      }}
                    >
                      Terminer la séance
                    </button>
                  </div>
                </>
              ) : null}
            </section>
          ) : null}

          {ecran === "revision" && revision ? (
            <section className="contenu-ecran" aria-live="polite">
              {revision.index >= revision.lettres.length ? (
                <>
                  <div className="scene fin">
                    <p className="gros">
                      {revision.resultats.filter((resultat) => resultat === "toute seule").length}
                      {" / "}
                      {revision.resultats.length}
                    </p>
                    <p>Trouvés toute seule</p>
                    <AfficherEtoiles
                      grapheme={graphemeCourant ?? ""}
                      etat={graphemeCourant ? donnees.graphèmes[graphemeCourant] ?? etatVide() : etatVide()}
                    />
                  </div>
                  <div className="boutons deux">
                    <button className="btn bleu" onClick={demarrerRevision}>
                      Encore une fois
                    </button>
                    <button className="btn clair" onClick={() => setEcran("accueil")}>
                      Accueil
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="compteur compteur-grand">
                    {revision.index + 1} / {revision.lettres.length}
                  </div>
                  <div className="scene">
                    {revision.indice ? (
                      <div className="perso-boite">
                        <Personnage grapheme={revision.lettres[revision.index]} />
                        <p className="perso-nom">
                          {contenu.graphemes[revision.lettres[revision.index]].nom}
                        </p>
                        <p className="perso-histoire">
                          {contenu.graphemes[revision.lettres[revision.index]].histoire}
                        </p>
                      </div>
                    ) : (
                      <p className="lettre-geante">
                        {contenu.graphemes[revision.lettres[revision.index]].ecrit}
                      </p>
                    )}
                  </div>
                  {!revision.indice ? (
                    <div className="boutons une rangee">
                      <button
                        className="btn clair"
                        onClick={() => setRevision({ ...revision, indice: true })}
                      >
                        Montrer le personnage
                      </button>
                    </div>
                  ) : null}
                  <BoutonsReponse onReponse={repondreEnRevision} />
                </>
              )}
            </section>
          ) : null}

          {ecran === "syllabes" ? (
            <section className="contenu-ecran">
              <div className="onglets">
                <button
                  className="onglet"
                  aria-pressed={ongletLibre === "syllabes"}
                  onClick={() => setOngletLibre("syllabes")}
                >
                  Syllabes
                </button>
                <button
                  className="onglet"
                  aria-pressed={ongletLibre === "mots"}
                  onClick={() => setOngletLibre("mots")}
                >
                  Mots
                </button>
              </div>
              <div className="scene">
                {ongletLibre === "syllabes" && syllabesCourantes.length > 0 ? (
                  <SyllabeAffichee
                    syllabe={
                      syllabesCourantes[
                        indexSyllabeLibre % syllabesCourantes.length
                      ].syllabe
                    }
                    graphèmes={
                      syllabesCourantes[
                        indexSyllabeLibre % syllabesCourantes.length
                      ].graphèmes
                    }
                  />
                ) : ongletLibre === "mots" && motsCourants.length > 0 ? (
                  <MotAffiche
                    mot={motsCourants[indexMotLibre % motsCourants.length]}
                    sonDuJour={graphemeCourant ?? ""}
                    etatDuJour={
                      graphemeCourant
                        ? donnees.graphèmes[graphemeCourant] ?? etatVide()
                        : etatVide()
                    }
                  />
                ) : (
                  <p className="perso-histoire">
                    Encore un peu de patience : il faut quelques lettres de plus.
                  </p>
                )}
              </div>
              <div className="boutons deux">
                <button
                  className="btn vert"
                  onClick={() => {
                    if (ongletLibre === "syllabes" && syllabesCourantes.length > 0) {
                      setIndexSyllabeLibre(indexSyllabeLibre + 1);
                      noterLecture(
                        "syllabesLues",
                        syllabesCourantes[
                          indexSyllabeLibre % syllabesCourantes.length
                        ].graphèmes,
                      );
                    } else if (ongletLibre === "mots" && motsCourants.length > 0) {
                      setIndexMotLibre(indexMotLibre + 1);
                      noterLecture(
                        "motsLus",
                        motsCourants[indexMotLibre % motsCourants.length].graphèmes,
                      );
                    }
                  }}
                >
                  Elle a lu !
                  <small>Suivant</small>
                </button>
                <button
                  className="btn clair"
                  onClick={() => {
                    if (ongletLibre === "syllabes") {
                      setIndexSyllabeLibre(indexSyllabeLibre + 1);
                    } else {
                      setIndexMotLibre(indexMotLibre + 1);
                    }
                  }}
                >
                  Autre chose
                  <small>On passe</small>
                </button>
              </div>
            </section>
          ) : null}

          {ecran === "chasse" && chasse ? (
            <section className="contenu-ecran chasse-ecran" aria-live="polite">
              {chasse.terminee ? (
                <div className="scene fin">
                  <p className="gros">Bravo !</p>
                  <p>La chasse au son est terminée.</p>
                </div>
              ) : chasse.mots[chasse.index] ? (
                <>
                  <div className="scene">
                    <p className="perso-histoire">
                      Touche toutes les lettres qui font le son « {chasse.son} ».
                    </p>
                    <MotChasseAffiche
                      chasse={chasse.mots[chasse.index]}
                      selection={chasse.selection}
                      bloque={chasse.motReussi}
                      onChoisir={choisirLettreChasse}
                    />
                    {chasse.selection.some(
                      (index) => !chasse.mots[chasse.index].lettres[index]?.cible,
                    ) ? (
                      <p className="retour-jeu" role="status">
                        Certaines lettres ne font pas ce son. Touche-les à nouveau pour les retirer.
                      </p>
                    ) : null}
                    {chasse.motReussi ? (
                      <p className="retour-jeu" role="status">
                        Bravo ! Tu as trouvé toutes les lettres.
                      </p>
                    ) : null}
                  </div>
                  {chasse.motReussi ? (
                    <div className="boutons une">
                      <button className="btn vert" onClick={suivantChasse}>
                        {chasse.index + 1 >= chasse.mots.length
                          ? "Terminer la chasse"
                          : "Mot suivant"}
                      </button>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="scene">
                  <p className="perso-histoire">
                    Il n'y a pas encore de mot lisible avec ce son.
                  </p>
                </div>
              )}
            </section>
          ) : null}

          {ecran === "paires" && paires ? (
            <section className="contenu-ecran paires-ecran" aria-live="polite">
              {paires.paires.length === 0 ? (
                <>
                  <div className="scene">
                    <p className="perso-histoire">
                      Pas encore de paires, reviens plus tard
                    </p>
                  </div>
                  <div className="boutons une">
                    <button className="btn bleu" onClick={() => setEcran("accueil")}>
                      Accueil
                    </button>
                  </div>
                </>
              ) : paires.phase === "terminee" ? (
                <>
                  <div className="scene fin">
                    <p className="gros">Bravo !</p>
                    <p>Toutes les paires pièges sont terminées.</p>
                  </div>
                  <div className="boutons une">
                    <button className="btn bleu" onClick={() => setEcran("accueil")}>
                      Accueil
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="scene">
                    {paires.phase === "parent" ? (
                      <p className="perso-histoire">
                        Parent, choisis le mot que tu vas lire à voix haute.
                      </p>
                    ) : paires.phase === "enfant" ? (
                      <p className="perso-histoire">
                        Écoute le parent, puis touche le mot entendu.
                      </p>
                    ) : (
                      <p className="perso-histoire">
                        Bravo ! Tu as trouvé le mot entendu.
                      </p>
                    )}
                    <div className="choix-mots">
                      {paires.paires[paires.index]?.mots.map((mot) => (
                        <button
                          className="mot-paire"
                          key={mot}
                          type="button"
                          disabled={paires.phase === "resultat"}
                          onClick={() => choisirMotPaire(mot)}
                        >
                          {mot}
                        </button>
                      ))}
                    </div>
                    {paires.erreur ? (
                      <p className="retour-jeu" role="status">
                        Ce n'est pas le mot entendu. Réessaie.
                      </p>
                    ) : null}
                  </div>
                  <div className="boutons deux">
                    {paires.phase === "resultat" ? (
                      <button className="btn vert" onClick={suivantePaire}>
                        {paires.index + 1 >= paires.paires.length
                          ? "Terminer les paires"
                          : "Paire suivante"}
                      </button>
                    ) : null}
                    <button className="btn clair" onClick={() => setEcran("accueil")}>
                      Accueil
                    </button>
                  </div>
                </>
              )}
            </section>
          ) : null}

          {ecran === "album" ? (
            <section className="contenu-ecran">
              {personnageAlbum ? (
                dessinAlbum ? (
                  <>
                    <div className="scene">
                      <Dessin
                        canvasRef={canvasRef}
                        dessin={donnees.dessins[personnageAlbum]}
                        onError={signalerErreurDessin}
                      />
                    </div>
                    <div className="boutons deux">
                      <button
                        className="btn vert"
                        onClick={() =>
                          sauvegarderDessin(() => setDessinAlbum(false))
                        }
                      >
                        Garder le dessin
                      </button>
                      <button className="btn clair" onClick={() => setDessinAlbum(false)}>
                        Annuler
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="scene">
                      <div className="perso-boite">
                        <Personnage grapheme={personnageAlbum} />
                        <p className="perso-nom">
                          {contenu.graphemes[personnageAlbum].ecrit} — «{" "}
                          {contenu.graphemes[personnageAlbum].son} »
                        </p>
                        <p className="perso-histoire">
                          {contenu.graphemes[personnageAlbum].histoire}
                        </p>
                        <p className="perso-histoire">
                          <b>Le geste :</b> {contenu.graphemes[personnageAlbum].geste}
                        </p>
                        {motsLisiblesAvecGraphème(
                          donnees.appris,
                          donnees.courant ?? "",
                          personnageAlbum,
                        ).length > 0 ? (
                          <p className="perso-histoire">
                            <b>On le trouve dans :</b>{" "}
                            {motsLisiblesAvecGraphème(
                              donnees.appris,
                              donnees.courant ?? "",
                              personnageAlbum,
                            )
                              .slice(0, 5)
                              .map(({ mot }) => mot)
                              .join(" · ")}
                          </p>
                        ) : null}
                        {donnees.dessins[personnageAlbum] ? (
                          <img
                            className="dessin-enfant"
                            src={donnees.dessins[personnageAlbum]}
                            alt={`son dessin de ${contenu.graphemes[personnageAlbum].nom}`}
                          />
                        ) : null}
                      </div>
                    </div>
                    <div className="boutons deux">
                      <button className="btn bleu" onClick={() => setDessinAlbum(true)}>
                        {donnees.dessins[personnageAlbum]
                          ? "Refaire le dessin"
                          : "Dessiner ce copain"}
                      </button>
                      <button
                        className="btn clair"
                        onClick={() => setPersonnageAlbum(null)}
                      >
                        Retour à l'album
                      </button>
                    </div>
                  </>
                )
              ) : (
                <div className="album">
                  {graphèmesConnus.map((grapheme) => (
                    <button
                      key={grapheme}
                      className={`vignette${grapheme === graphemeCourant ? " jour" : ""}`}
                      onClick={() => setPersonnageAlbum(grapheme)}
                    >
                      {donnees.dessins[grapheme] ? (
                        <img src={donnees.dessins[grapheme]} alt="" />
                      ) : (
                        <Personnage grapheme={grapheme} />
                      )}
                      <b>{contenu.graphemes[grapheme]?.nom ?? grapheme}</b>
                      <AfficherEtoiles
                        grapheme={grapheme}
                        etat={donnees.graphèmes[grapheme] ?? etatVide()}
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {ecran === "parent" ? (
            <section className="contenu-ecran suivi-parent">
              <div className="parent">
                <h3>Lettre du jour : « {graphemeCourant ?? "—"} »</h3>
                <p className="conseil">
                  {graphemeCourant
                    ? "Les résultats et les dessins sont gardés sur cet appareil."
                    : "Tous les personnages ouverts ont été appris."}
                </p>
                {graphemeCourant ? (
                  <div className="etat-du-jour">
                    <span>Les étoiles de « {graphemeCourant} »</span>
                    <AfficherEtoiles
                      grapheme={graphemeCourant}
                      etat={donnees.graphèmes[graphemeCourant] ?? etatVide()}
                    />
                  </div>
                ) : null}
                {graphemeCourant ? (
                  <div className="validation-parent">
                    <button
                      className={`btn ${validationVerte(
                        donnees.graphèmes[graphemeCourant] ?? {},
                      ) ? "vert" : "clair"}`}
                      onClick={validerLettre}
                      disabled={validationProposee?.ok !== true}
                    >
                      Elle connaît cette lettre
                      <small>Le parent valide « {graphemeCourant} »</small>
                    </button>
                    {validationProposee?.ok === false &&
                    validationProposee.raison === "sans-lettre-du-jour" ? (
                      <p className="note-parent">
                        Une prochaine lettre doit d'abord être ouverte.
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {messageParent ? (
                  <p className="message-parent" role="status">
                    {messageParent}
                  </p>
                ) : null}
                <h3>Choisir une lettre ouverte</h3>
                <div className="choix-lettres-parent">
                  {progression.graphèmesOuverts
                    .filter(
                      (grapheme) =>
                        !donnees.appris.includes(grapheme) &&
                        grapheme !== graphemeCourant,
                    )
                    .map((grapheme) => (
                      <button
                        className="mini"
                        key={grapheme}
                        onClick={() => choisirLettreDuJour(grapheme)}
                      >
                        Choisir « {contenu.graphemes[grapheme]?.ecrit ?? grapheme} »
                      </button>
                    ))}
                </div>
                <p className="note-parent">
                  Le bouton de validation est mis en avant quand les étoiles 1 et 2
                  sont acquises.
                </p>
                <div className="actions-sauvegarde" aria-label="Sauvegarde">
                  <button className="mini" onClick={() => void exporterSauvegarde()}>
                    Exporter la sauvegarde
                  </button>
                  <button
                    className="mini"
                    onClick={() => inputSauvegardeRef.current?.click()}
                  >
                    Importer une sauvegarde
                  </button>
                  <button className="mini" onClick={importerSauvegardeAncienne}>
                    Importer la sauvegarde de la v2
                  </button>
                </div>
                {[...graphèmesConnus]
                  .sort(
                    (a, b) =>
                      (donnees.graphèmes[a]?.score ?? 0) -
                      (donnees.graphèmes[b]?.score ?? 0),
                  )
                  .map((grapheme) => {
                    const etat = donnees.graphèmes[grapheme] ?? etatVide();
                    const score = Math.max(0, Math.min(5, etat.score ?? 0));
                    return (
                      <div className="ligne" key={grapheme}>
                        <span className="lettre-suivi">{contenu.graphemes[grapheme]?.ecrit ?? grapheme}</span>
                        <AfficherEtoiles grapheme={grapheme} etat={etat} />
                        <span className="jauge" aria-label={`score ${score} sur 5`}>
                          <i style={{ width: `${score * 20}%` }} />
                        </span>
                        <span className="n">
                          {etat.ok} seule · {etat.indice} indice · {etat.pasTrouve} non
                        </span>
                      </div>
                    );
                  })}
                <button className="mini rouge" onClick={remiseAZero}>
                  Tout remettre à zéro
                </button>
              </div>
            </section>
          ) : null}
      {confirmationImport ? (
        <div className="fenetre-confirmation" role="dialog" aria-modal="true" aria-labelledby="titre-confirmation">
          <div className="confirmation">
            <h3 id="titre-confirmation">Remplacer la progression ?</h3>
            <p>
              Cette sauvegarde remplacera les lettres, les étoiles, les scores
              et les dessins déjà enregistrés.
            </p>
            <div className="boutons deux">
              <button
                className="btn rouge"
                onPointerDown={commencerAppuiConfirmation}
                onPointerUp={finirAppuiConfirmation}
                onPointerCancel={finirAppuiConfirmation}
                onPointerLeave={finirAppuiConfirmation}
                onContextMenu={(event) => event.preventDefault()}
              >
                Remplacer
                <small>{progressionAppui > 0 ? `Maintenir ${Math.round(progressionAppui)} %` : "Maintenir 2 secondes"}</small>
                <span className="progression-confirmation" aria-hidden="true">
                  <i style={{ width: `${progressionAppui}%` }} />
                </span>
              </button>
              <button
                className="btn clair"
                onClick={() => {
                  finirAppuiConfirmation();
                  setConfirmationImport(null);
                }}
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      ) : null}
        </>
      )}
    </main>
  );
}
