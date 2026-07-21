import { Link } from "react-router-dom";
import { starsText } from "../lib/format.js";

export default function BookCard({ book, badge }) {
  return (
    <Link className="book-card" to={`/livres/${book.id_livre}`} style={{ position: "relative" }}>
      {badge != null && (
        <span
          style={{
            position: "absolute",
            top: -8,
            right: -8,
            background: "var(--stamp)",
            color: "white",
            borderRadius: "50%",
            width: 24,
            height: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "0.65rem",
            fontWeight: 700,
            zIndex: 1,
          }}
        >
          {badge}
        </span>
      )}
      <div className="cover">
        <span className="cover-icon">📖</span>
        <div className="cover-title">{book.titre}</div>
      </div>
      <p className="title">{book.titre}</p>
      <p className="authors">{book.auteurs || "Auteur inconnu"}</p>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span className="stars">{starsText(book.note_moyenne)}</span>
        <span className={`availability ${book.nb_exemplaires_dispo > 0 ? "yes" : "no"}`}>
          {book.nb_exemplaires_dispo > 0 ? "Disponible" : "Indisponible"}
        </span>
      </div>
    </Link>
  );
}
