import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("navigation des écrans", () => {
  it("ouvre un écran depuis l'accueil et permet de revenir", () => {
    render(<App />);

    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Choisir un écran" })).getByRole(
        "button",
        { name: "séance" },
      ),
    );
    expect(screen.getByRole("heading", { name: "séance" })).toBeTruthy();

    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Navigation" })).getByRole(
        "button",
        { name: "accueil" },
      ),
    );
    expect(screen.getByRole("heading", { name: "accueil" })).toBeTruthy();
  });
});
