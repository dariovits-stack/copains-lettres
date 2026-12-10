import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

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
  });
});
