import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App";
import { acquisDepart, chassesAuSon } from "./moteur";

describe("navigation des écrans", () => {
  it("ouvre un écran depuis l'accueil et permet de revenir", () => {
    render(<App />);
    expect(screen.getAllByText("Les copains des lettres")).toHaveLength(1);

    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Choisir un écran" })).getByRole(
        "button",
        { name: "Séance" },
      ),
    );
    expect(screen.getByRole("heading", { name: "Séance" })).toBeTruthy();

    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Navigation" })).getByRole(
        "button",
        { name: "Accueil" },
      ),
    );
    expect(screen.getByRole("heading", { name: "Accueil" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Chasse au son/ }));
    expect(screen.getByRole("heading", { name: "Chasse au son" })).toBeTruthy();
    expect(screen.getByText(/Touche toutes les lettres qui font le son/)).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Accueil" })).toHaveLength(1);
    const chasse = chassesAuSon(acquisDepart(), "m")[0];
    const lettres = screen.getAllByRole("button", { name: /^Lettre / });
    for (const { index } of chasse.lettres.filter(({ cible }) => cible)) {
      fireEvent.click(lettres[index]);
    }
    expect(screen.getByText("Bravo ! Tu as trouvé toutes les lettres.")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: /Mot suivant|Terminer la chasse/ }),
    );

    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Navigation" })).getByRole(
        "button",
        { name: "Accueil" },
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: /Paires pièges/ }));
    expect(
      screen.getByText("Pas encore de paires, reviens plus tard"),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "mot" })).toBeNull();
  });

  it("affiche les mondes verrouillés et les étoiles des niveaux", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Carte des mondes/ }));

    expect(
      screen.getByRole("button", { name: /Monde 1, Les lettres qui chantent, ouvert/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Monde 2, Les lettres qui claquent, fermé/ })
        .hasAttribute("disabled"),
    ).toBe(true);

    fireEvent.click(
      screen.getByRole("button", { name: /Monde 1, Les lettres qui chantent/ }),
    );
    expect(
      screen.getByRole("listitem", { name: /Niveau 1, a, ouvert, 3 étoiles/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole("listitem", { name: /Niveau 10, u, verrouillé, 0 étoiles/ }),
    ).toBeTruthy();
  });

  it("n'ouvre le suivi parent qu'après deux secondes d'appui long", () => {
    vi.useFakeTimers();
    render(<App />);
    const lienParent = screen.getByRole("button", { name: "Suivi pour le parent" });

    fireEvent.click(lienParent);
    expect(screen.getByRole("status").textContent).toContain("Appuie longtemps");
    expect(screen.queryByRole("heading", { name: "Suivi pour le parent" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Elle connaît cette lettre/ }),
    ).toBeNull();

    fireEvent.pointerDown(lienParent);
    act(() => vi.advanceTimersByTime(1999));
    expect(screen.queryByRole("heading", { name: "Suivi pour le parent" })).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("heading", { name: "Suivi pour le parent" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Elle connaît cette lettre/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Exporter la sauvegarde" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Importer une sauvegarde" }),
    ).toBeTruthy();

    vi.useRealTimers();
  });
});
