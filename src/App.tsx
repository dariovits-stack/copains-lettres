import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  contenu,
  etoilesGraphème,
  graphèmesDeSyllabe,
  graphèmesOuverts,
  lettreDuJour,
  marquerLecture,
  mettreAJourEtoile1,
  miseAJourRevision,
  motsLisibles,
  motsLisiblesAvecGraphème,
  preparerSeanceDuJour,
  revisionsLibres,
  syllabesLisibles,
  validationVerte,
  type GraphemeId,
  type MotPourLecture,
} from "./moteur";
import Dessin from "./ecrans/Dessin";
import Personnage from "./ecrans/Personnage";
import {
  chargerEtat,
  etatInitial,
  sauvegarderEtat,
  type DonneesApplication,
  type StatistiquesGraphème,
} from "./ecrans/stockage";

type Ecran = "accueil" | "seance" | "revision" | "syllabes" | "album" | "parent";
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

function messageErreur(erreur: unknown): string {
  return erreur instanceof Error ? erreur.message : "Une erreur inattendue est survenue.";
}

function aujourdHui(): string {
  return new Date().toISOString().slice(0, 10);
}

function etatVide(): StatistiquesGraphème {
  return { score: 0, ok: 0, indice: 0, pasTrouve: 0 };
}

function BoutonsReponse({
  onReponse,
}: {
  onReponse: (resultat: Resultat) => void;
}) {
  return (
    <div className="boutons">
      <button className="btn vert" onClick={() => onReponse("toute seule")}>
        trouvé
        <small>toute seule</small>
      </button>
      <button className="btn orange" onClick={() => onReponse("avec l'indice")}>
        trouvé
        <small>avec l'indice</small>
      </button>
      <button className="btn rouge" onClick={() => onReponse("pas trouvé")}>
        pas trouvé
        <small>on la revoit</small>
      </button>
    </div>
  );
}

function IndicateurEtapes({ etape }: { etape: 1 | 2 | 3 }) {
  return (
    <div className="etapes" aria-label={`étape ${etape} sur 3`}>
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

function MotAffiche({ mot }: { mot: MotPourLecture }) {
  return (
    <p className="mot" aria-label={mot.mot}>
      {mot.syllabes.map((syllabe, index) => (
        <span className={`s${(index % 3) + 1}`} key={`${syllabe}-${index}`}>
          {syllabe}
        </span>
      ))}
    </p>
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
  const [indexSyllabeLibre, setIndexSyllabeLibre] = useState(0);
  const [indexMotLibre, setIndexMotLibre] = useState(0);
  const [ongletLibre, setOngletLibre] = useState<"syllabes" | "mots">("syllabes");
  const [personnageAlbum, setPersonnageAlbum] = useState<GraphemeId | null>(null);
  const [dessinAlbum, setDessinAlbum] = useState(false);
  const canvasRef: RefObject<HTMLCanvasElement | null> = useRef(null);

  const signalerErreurDessin = useCallback((message: string) => {
    setErreurStockage(message);
  }, []);

  useEffect(() => {
    let actif = true;
    void chargerEtat()
      .then((sauvegarde) => {
        if (!actif) return;
        if (sauvegarde) {
          setDonnees({ ...etatInitial(), ...sauvegarde });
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
      return {
        ...precedentes,
        graphèmes: {
          ...precedentes.graphèmes,
          [grapheme]: { ...apresEtoile, ...compteurs },
        },
      };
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
      return {
        ...precedentes,
        graphèmes: suivants,
      };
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
      setEcran("accueil");
      return;
    }
    const nouveauxEtats = {
      ...donnees.graphèmes,
      [grapheme]: {
        ...(donnees.graphèmes[grapheme] ?? etatVide()),
        valideParParent: true,
      },
    };
    const validations = Object.fromEntries(
      Object.entries(nouveauxEtats).map(([id, etat]) => [
        id,
        etat.valideParParent === true,
      ]),
    );
    const appris = donnees.appris.includes(grapheme)
      ? donnees.appris
      : [...donnees.appris, grapheme];
    const ouverts = graphèmesOuverts(nouveauxEtats, validations);
    const suivant = lettreDuJour(appris, ouverts);
    setDonnees({
      ...donnees,
      appris,
      courant: suivant ?? null,
      graphèmes: nouveauxEtats,
    });
    setSeance(null);
    setEcran("accueil");
  }

  function remiseAZero() {
    if (!window.confirm("effacer les résultats et les dessins ?")) return;
    setDonnees(etatInitial());
    setSeance(null);
    setRevision(null);
    setPersonnageAlbum(null);
    setDessinAlbum(false);
    setEcran("accueil");
  }

  const graphemeCourant = donnees.courant;
  const dataCourante = graphemeCourant
    ? contenu.graphemes[graphemeCourant]
    : undefined;
  const compteurSeance =
    seance?.etape === 1
      ? `${Math.min(seance.indexRevision + 1, seance.revisions.length)} / ${seance.revisions.length}`
      : seance?.etape === 3 && seance.partieLecture === "syllabes"
        ? `syllabe ${seance.indexSyllabe + 1} / ${seance.syllabes.length}`
        : seance?.etape === 3
            ? `mot ${Math.min(seance.indexMot + 1, seance.mots.length)} / ${seance.mots.length}`
          : "";

  const titres: Record<Exclude<Ecran, "accueil">, string> = {
    seance:
      seance?.etape === 1
        ? "1. on retrouve les copains"
        : seance?.etape === 2
          ? "2. le nouveau copain"
          : seance?.etape === 3
            ? `3. on lit avec « ${graphemeCourant ?? ""} »`
            : "c'est fini !",
    revision: "retrouver les copains",
    syllabes: "syllabes et mots",
    album: personnageAlbum
      ? contenu.graphemes[personnageAlbum]?.nom ?? "l'album"
      : "l'album",
    parent: "suivi pour le parent",
  };

  return (
    <main className="app">
      {erreurStockage ? (
        <p className="erreur-stockage" role="alert">
          {erreurStockage}
        </p>
      ) : null}

      {ecran === "accueil" ? (
        <section className="accueil">
          <h2 className="sr-only">accueil</h2>
          <div className="titre">
            <p className="app-kicker">les copains des lettres</p>
            <h1>les copains des lettres</h1>
            <p>chaque lettre est un personnage. on le retrouve, on l'apprend, on lit avec lui.</p>
          </div>
          <nav className="tuiles" aria-label="Choisir un écran">
            {graphemeCourant ? (
              <button
                className="tuile phare"
                aria-label="séance"
                onClick={demarrerSeance}
              >
                <Personnage grapheme={graphemeCourant} />
                <span className="txt">
                  <b>la séance du jour</b>
                  <span>
                    révisions, le nouveau copain « {graphemeCourant} », puis des mots.
                    environ 12 minutes.
                  </span>
                </span>
              </button>
            ) : (
              <div className="tuile phare tuile-finie">
                <span className="emoji" aria-hidden="true">🎉</span>
                <span className="txt">
                  <b>bravo !</b>
                  <span>tous les personnages ouverts ont été appris.</span>
                </span>
              </div>
            )}
            <button className="tuile" onClick={demarrerRevision}>
              <span className="emoji" aria-hidden="true">👋</span>
              <b>retrouver les copains</b>
              <span>dix lettres : celles qui hésitent reviennent plus souvent.</span>
            </button>
            <button
              className="tuile"
              onClick={() => {
                setOngletLibre("syllabes");
                setEcran("syllabes");
              }}
            >
              <span className="emoji" aria-hidden="true">🤝</span>
              <b>syllabes et mots</b>
              <span>deux personnages se rencontrent, puis de vrais mots à lire.</span>
            </button>
            <button className="tuile" onClick={() => setEcran("album")}>
              <span className="emoji" aria-hidden="true">📖</span>
              <b>l'album</b>
              <span>les personnages appris, leurs histoires et ses dessins.</span>
            </button>
          </nav>
          <button className="lien-parent" onClick={() => setEcran("parent")}>
            suivi pour le parent
          </button>
        </section>
      ) : (
        <>
          {ecran === "seance" ? <h1 className="sr-only">séance</h1> : null}
          <header className="barre">
            <nav aria-label="Navigation">
              <button
                className="retour"
                aria-label="accueil"
                onClick={() => setEcran("accueil")}
              >
                ← <span className="sr-only">accueil</span>
                <span aria-hidden="true">accueil</span>
              </button>
            </nav>
            <h2>{titres[ecran]}</h2>
            <span className="espace" />
            <span className="compteur">
              {ecran === "seance" ? compteurSeance : ""}
              {ecran === "album" && !personnageAlbum
                ? `${graphèmesConnus.length} personnages`
                : ""}
            </span>
          </header>

          {ecran === "seance" && seance && graphemeCourant ? (
            <section className="contenu-ecran" aria-live="polite">
              {seance.etape === 1 ? (
                <>
                  <IndicateurEtapes etape={1} />
                  <div className="scene">
                    {seance.revisions.length === 0 ||
                    seance.indexRevision >= seance.revisions.length ? (
                      <div className="perso-boite">
                        <p className="perso-histoire">on passe au nouveau copain.</p>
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
                        continuer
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
                            montrer le personnage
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
                        <Personnage grapheme={graphemeCourant} />
                        <p className="perso-nom">
                          {dataCourante?.nom} — « {dataCourante?.son} »
                        </p>
                        <p className="perso-histoire">{dataCourante?.histoire}</p>
                      </div>
                    ) : seance.sousEtape === 1 ? (
                      <div className="perso-boite">
                        <p className="lettre-geante">{dataCourante?.ecrit}</p>
                        <p className="perso-histoire">
                          <b>le geste :</b> {dataCourante?.geste}
                        </p>
                        <p className="perso-histoire">
                          faites-le tous les deux en disant « {dataCourante?.son} »,
                          trois fois de suite.
                        </p>
                      </div>
                    ) : (
                      <div className="dessin-zone">
                        <p className="perso-histoire">
                          dessine {dataCourante?.nom} avec ton doigt.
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
                          ? "on fait le geste ensemble"
                          : "maintenant, elle dessine"}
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
                        garder le dessin
                        <small>il rejoint l'album</small>
                      </button>
                      <button
                        className="btn clair"
                        onClick={() => setSeance({ ...seance, etape: 3 })}
                      >
                        passer
                        <small>on dessinera plus tard</small>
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
                      <MotAffiche mot={seance.mots[seance.indexMot]} />
                    ) : seance.mots.length === 0 ? (
                      <p className="perso-histoire">
                        encore un peu de patience : il faut quelques lettres de plus.
                      </p>
                    ) : (
                      <p className="perso-histoire">bravo, les mots sont terminés !</p>
                    )}
                  </div>
                  {seance.partieLecture === "syllabes" &&
                  seance.indexSyllabe < seance.syllabes.length ? (
                    <div className="boutons deux">
                      <button className="btn vert" onClick={enregistrerLecture}>
                        elle a lu !
                      </button>
                      <button className="btn clair" onClick={passerLecture}>
                        on passe
                      </button>
                    </div>
                  ) : seance.indexMot < seance.mots.length ? (
                    <div className="boutons deux">
                      <button className="btn vert" onClick={enregistrerLecture}>
                        elle a lu !
                      </button>
                      <button className="btn clair" onClick={passerLecture}>
                        on passe
                      </button>
                    </div>
                  ) : (
                    <div className="boutons une">
                      <button className="btn bleu" onClick={terminerSeance}>
                        terminer la séance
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
                    <p>lettres retrouvées toute seule</p>
                    <AfficherEtoiles
                      grapheme={graphemeCourant}
                      etat={donnees.graphèmes[graphemeCourant] ?? etatVide()}
                    />
                    <p className="perso-histoire">
                      ta séance est terminée. bravo !
                    </p>
                  </div>
                  <div className="boutons deux">
                    <button
                      className={`btn ${validationVerte(
                        donnees.graphèmes[graphemeCourant] ?? {},
                      ) ? "vert" : "clair"}`}
                      onClick={validerLettre}
                    >
                      elle connaît « {graphemeCourant} »
                      <small>le parent valide ce copain</small>
                    </button>
                    <button
                      className="btn bleu"
                      onClick={() => {
                        setSeance(null);
                        setEcran("accueil");
                      }}
                    >
                      on garde « {graphemeCourant} »
                      <small>on la retravaille demain</small>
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
                    <p>trouvés toute seule</p>
                    <AfficherEtoiles
                      grapheme={graphemeCourant ?? ""}
                      etat={graphemeCourant ? donnees.graphèmes[graphemeCourant] ?? etatVide() : etatVide()}
                    />
                  </div>
                  <div className="boutons deux">
                    <button className="btn bleu" onClick={demarrerRevision}>
                      encore une fois
                    </button>
                    <button className="btn clair" onClick={() => setEcran("accueil")}>
                      accueil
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
                        montrer le personnage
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
                  syllabes
                </button>
                <button
                  className="onglet"
                  aria-pressed={ongletLibre === "mots"}
                  onClick={() => setOngletLibre("mots")}
                >
                  mots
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
                  <MotAffiche mot={motsCourants[indexMotLibre % motsCourants.length]} />
                ) : (
                  <p className="perso-histoire">
                    encore un peu de patience : il faut quelques lettres de plus.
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
                  elle a lu !
                  <small>suivant</small>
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
                  autre chose
                  <small>on passe</small>
                </button>
              </div>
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
                        garder le dessin
                      </button>
                      <button className="btn clair" onClick={() => setDessinAlbum(false)}>
                        annuler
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
                          <b>le geste :</b> {contenu.graphemes[personnageAlbum].geste}
                        </p>
                        {motsLisiblesAvecGraphème(
                          donnees.appris,
                          donnees.courant ?? "",
                          personnageAlbum,
                        ).length > 0 ? (
                          <p className="perso-histoire">
                            <b>on le trouve dans :</b>{" "}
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
                          ? "refaire le dessin"
                          : "dessiner ce copain"}
                      </button>
                      <button
                        className="btn clair"
                        onClick={() => setPersonnageAlbum(null)}
                      >
                        retour à l'album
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
                <h3>lettre du jour : « {graphemeCourant ?? "—"} »</h3>
                <p className="conseil">
                  {graphemeCourant
                    ? "les résultats et les dessins sont gardés sur cet appareil."
                    : "tous les personnages ouverts ont été appris."}
                </p>
                {graphemeCourant ? (
                  <div className="etat-du-jour">
                    <span>les étoiles de « {graphemeCourant} »</span>
                    <AfficherEtoiles
                      grapheme={graphemeCourant}
                      etat={donnees.graphèmes[graphemeCourant] ?? etatVide()}
                    />
                  </div>
                ) : null}
                <p className="note-parent">
                  le bouton de validation est mis en avant quand les étoiles 1 et 2
                  sont acquises.
                </p>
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
                  tout remettre à zéro
                </button>
              </div>
            </section>
          ) : null}
        </>
      )}
    </main>
  );
}
