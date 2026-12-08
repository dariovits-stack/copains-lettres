import { useState } from "react";

const ecrans = [
  "accueil",
  "séance",
  "révision",
  "syllabes et mots",
  "album",
  "dessin",
  "suivi parent",
] as const;

type Ecran = (typeof ecrans)[number];

export default function App() {
  const [ecran, setEcran] = useState<Ecran>("accueil");

  return (
    <main className="app">
      <header className="app-header">
        <p className="app-kicker">les copains des lettres</p>
        <h1>{ecran}</h1>
      </header>

      <section className="screen" aria-live="polite">
        {ecran === "accueil" ? (
          <nav className="screen-links" aria-label="Choisir un écran">
            {ecrans.slice(1).map((nom) => (
              <button key={nom} onClick={() => setEcran(nom)}>
                {nom}
              </button>
            ))}
          </nav>
        ) : (
          <button className="home-button" onClick={() => setEcran("accueil")}>
            accueil
          </button>
        )}
      </section>

      <nav className="bottom-nav" aria-label="Navigation">
        {ecrans.map((nom) => (
          <button
            key={nom}
            aria-current={ecran === nom ? "page" : undefined}
            onClick={() => setEcran(nom)}
          >
            {nom}
          </button>
        ))}
      </nav>
    </main>
  );
}
