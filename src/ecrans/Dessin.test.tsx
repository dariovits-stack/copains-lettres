import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import Dessin from "./Dessin";

function TestDessin() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  return <Dessin canvasRef={canvasRef} onError={vi.fn()} />;
}

describe("dessin au doigt", () => {
  it("trace les mouvements du pointeur dans la zone de dessin", () => {
    const contexte = {
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(contexte);
    render(<TestDessin />);

    const canvas = screen.getByLabelText("zone de dessin");
    Object.defineProperty(canvas, "setPointerCapture", {
      configurable: true,
      value: vi.fn(),
    });
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      right: 600,
      bottom: 600,
      width: 600,
      height: 600,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 20, clientY: 30 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 40, clientY: 50 });
    fireEvent.pointerUp(canvas, { pointerId: 1 });

    expect(contexte.beginPath).toHaveBeenCalledOnce();
    expect(contexte.lineTo).toHaveBeenCalledTimes(2);
    expect(contexte.stroke).toHaveBeenCalledTimes(2);
  });
});
