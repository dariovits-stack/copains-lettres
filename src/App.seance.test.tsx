import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App";

describe("séance du jour", () => {
  it("va des révisions à la fin en parcourant les trois étapes", () => {
    const contexte = {
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(contexte);
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Séance" }));
    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: /trouvé\s*toute seule/i }));
    }

    expect(screen.getByText(/le nouveau copain/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /on fait le geste ensemble/i }));
    fireEvent.click(screen.getByRole("button", { name: /maintenant, elle dessine/i }));
    fireEvent.click(screen.getByRole("button", { name: /passer/i }));

    while (screen.queryByText(/syllabe \d+ \/ \d+/i)) {
      fireEvent.click(screen.getByRole("button", { name: /on passe/i }));
    }
    let passages = 0;
    while (screen.queryByRole("button", { name: /on passe/i }) && passages < 10) {
      fireEvent.click(screen.getByRole("button", { name: /on passe/i }));
      passages += 1;
    }

    expect(passages).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /terminer la séance/i }));
    expect(screen.getByText("Ta séance est terminée. Bravo !")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /elle connaît/i }),
    ).toBeNull();
  });
});
