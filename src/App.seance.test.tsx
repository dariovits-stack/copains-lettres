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

    fireEvent.click(screen.getByRole("button", { name: "séance" }));
    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: /trouvé\s*toute seule/i }));
    }

    expect(screen.getByText(/le nouveau copain/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "on fait le geste ensemble" }));
    fireEvent.click(screen.getByRole("button", { name: "maintenant, elle dessine" }));
    fireEvent.click(screen.getByRole("button", { name: /passer/i }));

    while (screen.queryByText(/syllabe \d+ \/ \d+/)) {
      fireEvent.click(screen.getByRole("button", { name: "on passe" }));
    }
    let passages = 0;
    while (screen.queryByRole("button", { name: "on passe" }) && passages < 10) {
      fireEvent.click(screen.getByRole("button", { name: "on passe" }));
      passages += 1;
    }

    expect(passages).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "terminer la séance" }));
    expect(screen.getByText("ta séance est terminée. bravo !")).toBeTruthy();
  });
});
