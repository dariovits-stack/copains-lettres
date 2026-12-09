import { useEffect, useRef, useState, type RefObject } from "react";

const couleurs = [
  { nom: "encre", valeur: "#22304A" },
  { nom: "bleu", valeur: "#4A6FD4" },
  { nom: "orange", valeur: "#E6A23C" },
  { nom: "vert", valeur: "#3E9E6B" },
  { nom: "rouge", valeur: "#D0574B" },
];

interface DessinProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  dessin?: string;
  onError: (message: string) => void;
}

export default function Dessin({
  canvasRef,
  dessin,
  onError,
}: DessinProps) {
  const [couleur, setCouleur] = useState(couleurs[0].valeur);
  const couleurRef = useRef(couleur);

  useEffect(() => {
    const canvas = canvasRef.current;
    const contexte = canvas?.getContext("2d");
    if (!canvas || !contexte) {
      onError("Le dessin au doigt n’est pas disponible sur cet appareil.");
      return;
    }

    contexte.fillStyle = "#fff";
    contexte.fillRect(0, 0, canvas.width, canvas.height);
    contexte.lineWidth = 16;
    contexte.lineCap = "round";
    contexte.lineJoin = "round";

    if (dessin) {
      const image = new Image();
      image.onload = () => contexte.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.onerror = () => onError("Le dessin enregistré n’a pas pu être affiché.");
      image.src = dessin;
    }

    let enTrainDeDessiner = false;
    const position = (event: PointerEvent) => {
      const rectangle = canvas.getBoundingClientRect();
      return [
        ((event.clientX - rectangle.left) / rectangle.width) * canvas.width,
        ((event.clientY - rectangle.top) / rectangle.height) * canvas.height,
      ] as const;
    };
    const commencer = (event: PointerEvent) => {
      canvas.setPointerCapture(event.pointerId);
      enTrainDeDessiner = true;
      const [x, y] = position(event);
      contexte.strokeStyle = couleurRef.current;
      contexte.beginPath();
      contexte.moveTo(x, y);
      contexte.lineTo(x + 0.1, y);
      contexte.stroke();
    };
    const continuer = (event: PointerEvent) => {
      if (!enTrainDeDessiner) return;
      const [x, y] = position(event);
      contexte.lineTo(x, y);
      contexte.stroke();
    };
    const terminer = () => {
      enTrainDeDessiner = false;
    };

    canvas.addEventListener("pointerdown", commencer);
    canvas.addEventListener("pointermove", continuer);
    canvas.addEventListener("pointerup", terminer);
    canvas.addEventListener("pointercancel", terminer);
    canvas.addEventListener("pointerleave", terminer);

    return () => {
      canvas.removeEventListener("pointerdown", commencer);
      canvas.removeEventListener("pointermove", continuer);
      canvas.removeEventListener("pointerup", terminer);
      canvas.removeEventListener("pointercancel", terminer);
      canvas.removeEventListener("pointerleave", terminer);
    };
  }, [canvasRef, dessin, onError]);

  function choisirCouleur(valeur: string) {
    couleurRef.current = valeur;
    setCouleur(valeur);
  }

  function effacer() {
    const canvas = canvasRef.current;
    const contexte = canvas?.getContext("2d");
    if (!canvas || !contexte) {
      onError("Le dessin n’a pas pu être effacé.");
      return;
    }
    contexte.fillStyle = "#fff";
    contexte.fillRect(0, 0, canvas.width, canvas.height);
  }

  return (
    <div className="dessin-zone">
      <canvas
        ref={canvasRef}
        width={600}
        height={600}
        aria-label="zone de dessin"
      />
      <div className="pinceaux" aria-label="couleurs du dessin">
        {couleurs.map((option) => (
          <button
            key={option.valeur}
            className="pot"
            style={{ backgroundColor: option.valeur }}
            aria-label={option.nom}
            aria-pressed={couleur === option.valeur}
            onClick={() => choisirCouleur(option.valeur)}
          />
        ))}
        <button className="gomme" onClick={effacer}>
          tout effacer
        </button>
      </div>
    </div>
  );
}
