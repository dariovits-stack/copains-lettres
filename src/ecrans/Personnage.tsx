import { contenu } from "../moteur";
import DecorPersonnage, { aDecorPersonnage } from "./DecorPersonnage";

interface PersonnageProps {
  grapheme: string;
  petit?: boolean;
  animation?: boolean;
}

export default function Personnage({
  grapheme,
  petit = false,
  animation = false,
}: PersonnageProps) {
  const data = contenu.graphemes[grapheme];
  if (!data) return null;

  const graphèmeComposé = data.ecrit.length > 1;
  const personnageDuModèle = aDecorPersonnage(grapheme);
  const lettres = [...data.ecrit];
  const taille = graphèmeComposé
    ? lettres.length === 2 ? 50 : 38
    : 82;

  return (
    <span
      className={`personnage${petit ? " personnage-petit" : ""}${animation ? " personnage-anime" : ""}`}
    >
      <svg
        viewBox="0 0 120 120"
        role="img"
        aria-label={data.nom}
        className="personnage-dessin"
      >
        {lettres.map((lettre, index) => (
          <text
            key={`${lettre}-${index}`}
            x={
              graphèmeComposé
                ? 60 + (index - (lettres.length - 1) / 2) * 28
                : 60
            }
            y="86"
            textAnchor="middle"
            fontFamily="Andika, sans-serif"
            fontSize={taille}
            fontWeight="700"
            fill="currentColor"
            className={animation && graphèmeComposé ? "son-lettre" : undefined}
          >
            {lettre}
          </text>
        ))}
        {personnageDuModèle ? (
          <DecorPersonnage grapheme={grapheme} />
        ) : (
          <>
            <circle cx="45" cy="58" r="4" fill="white" stroke="currentColor" />
            <circle cx="73" cy="58" r="4" fill="white" stroke="currentColor" />
            <circle cx="46" cy="58" r="1.5" fill="currentColor" />
            <circle cx="74" cy="58" r="1.5" fill="currentColor" />
            <path
              d="M55 70q5 5 10 0"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2"
            />
          </>
        )}
        {graphèmeComposé ? (
          <path
            d="M34 99q26 12 52 0"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2"
          />
        ) : null}
      </svg>
      <span className="personnage-emoji" aria-hidden="true">
        {data.emoji}
      </span>
    </span>
  );
}
