import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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
    expect(screen.getByText(/Parent, choisis le mot que tu vas lire/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "mot" }));
    expect(screen.getByText(/Écoute le parent, puis touche le mot entendu/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "mou" }));
    expect(screen.getByText("Ce n'est pas le mot entendu. Réessaie.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "mot" }));
    expect(screen.getByText("Bravo ! Tu as trouvé le mot entendu.")).toBeTruthy();
  });
});
