import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api.js";
import BookCard from "../components/BookCard.jsx";
import { BookGridSkeleton } from "../components/Skeletons.jsx";

export default function Recommendations() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/recommandations", { auth: true })
      .then((data) => setBooks(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 style={{ marginBottom: 6 }}>Pour vous</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>
        Suggestions basées sur vos emprunts et vos catégories préférées.
      </p>

      {loading && <BookGridSkeleton />}
      {error && <p className="error-msg">{error}</p>}
      {!loading && books.length === 0 && (
        <p style={{ color: "var(--muted)" }}>Empruntez quelques livres pour recevoir des recommandations.</p>
      )}

      {!loading && (
        <div className="book-grid">
          {books.map((b, i) => (
            <div key={b.id_livre} style={{ "--i": i }}>
              <BookCard book={b} badge={i < 3 ? i + 1 : null} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
