import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../lib/api.js";
import BookCard from "../components/BookCard.jsx";
import { BookGridSkeleton } from "../components/Skeletons.jsx";

export default function Catalog() {
  const [allBooks, setAllBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [champ, setChamp] = useState("titre");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("recherche", search);
    if (search) params.set("champ", champ);
    if (category) params.set("categorie", category);

    apiRequest(`/livres?${params.toString()}`)
      .then((rows) => {
        setAllBooks(rows);
        setError("");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [search, champ, category]);

  // Pas d'endpoint dédié pour la liste des catégories : on les déduit
  // des livres déjà chargés (champ "categories" séparé par virgules).
  const categories = useMemo(() => {
    const set = new Set();
    allBooks.forEach((b) => (b.categories || "").split(",").forEach((c) => c.trim() && set.add(c.trim())));
    return [...set].sort();
  }, [allBooks]);

  return (
    <div>
      <section className="hero">
        <div className="hero-spines">
          <span style={{ background: "var(--gold)" }} />
          <span style={{ background: "var(--stamp)" }} />
          <span style={{ background: "var(--primary-light)" }} />
          <span style={{ background: "var(--gold-light)" }} />
        </div>
        <span className="hero-eyebrow">Bibliothèque numérique</span>
        <h1>Trouvez votre prochaine lecture, sans jamais errer entre les rayons.</h1>
        <p>
          Recherchez par titre, auteur ou catégorie, réservez ce qui manque, et laissez notre assistant vous
          conseiller un livre adapté à vos goûts.
        </p>
        <div className="hero-stats">
          <div className="hero-stat">
            <div className="num">{allBooks.length}</div>
            <div className="label">Ouvrages</div>
          </div>
          <div className="hero-stat">
            <div className="num">{categories.length}</div>
            <div className="label">Catégories</div>
          </div>
          <div className="hero-stat">
            <div className="num">24/7</div>
            <div className="label">Assistant IA</div>
          </div>
        </div>
      </section>

      <p className="eyebrow">
        Catalogue — {allBooks.length} ouvrage{allBooks.length > 1 ? "s" : ""}
      </p>

      <div className="search-bar">
        <input
          placeholder="Rechercher..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: "1 1 260px" }}
        />
        <select value={champ} onChange={(e) => setChamp(e.target.value)}>
          <option value="titre">Titre</option>
          <option value="auteur">Auteur</option>
          <option value="categorie">Catégorie</option>
        </select>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 26 }}>
        <button
          className={`filter-pill ${category === "" ? "active" : ""}`}
          onClick={() => setCategory("")}
        >
          Toutes
        </button>
        {categories.map((c) => (
          <button
            key={c}
            className={`filter-pill ${category === c ? "active" : ""}`}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {loading && <BookGridSkeleton />}
      {error && <p className="error-msg">{error}</p>}
      {!loading && !error && allBooks.length === 0 && (
        <div className="empty-state">Aucun livre trouvé.</div>
      )}

      {!loading && (
        <div className="book-grid">
          {allBooks.map((b, i) => (
            <div key={b.id_livre} style={{ "--i": i }}>
              <BookCard book={b} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
