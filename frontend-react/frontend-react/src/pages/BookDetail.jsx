import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiRequest } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { formatDate, starsText } from "../lib/format.js";
import { BookDetailSkeleton } from "../components/Skeletons.jsx";

export default function BookDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const showToast = useToast();
  const [book, setBook] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  const [newReview, setNewReview] = useState({ note: 5, commentaire: "" });
  const [actionLoading, setActionLoading] = useState(false);

  function load() {
    apiRequest(`/livres/${id}`)
      .then((data) => setBook(data))
      .catch((err) => setError(err.message));
    apiRequest(`/avis/${id}`)
      .then((data) => setReviews(data))
      .catch(() => setReviews([]));
  }

  useEffect(load, [id]);

  async function handleLoan() {
    setActionLoading(true);
    try {
      await apiRequest("/emprunts", { method: "POST", auth: true, body: { id_livre: Number(id) } });
      showToast("Emprunt enregistré !");
      load();
    } catch (err) {
      showToast(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReserve() {
    setActionLoading(true);
    try {
      await apiRequest("/reservations", { method: "POST", auth: true, body: { id_livre: Number(id) } });
      showToast("Réservation enregistrée !");
      load();
    } catch (err) {
      showToast(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReviewSubmit(e) {
    e.preventDefault();
    try {
      await apiRequest("/avis", { method: "POST", auth: true, body: { id_livre: Number(id), ...newReview } });
      showToast("Avis publié !");
      setNewReview({ note: 5, commentaire: "" });
      load();
    } catch (err) {
      showToast(err.message);
    }
  }

  if (error) return <p className="error-msg">{error}</p>;
  if (!book) return <BookDetailSkeleton />;

  const disponible = (book.nb_exemplaires_dispo ?? 0) > 0;

  return (
    <div>
      <div className="card" style={{ padding: 26, marginBottom: 24, display: "flex", gap: 26, flexWrap: "wrap" }}>
        <div className="cover" style={{ width: 160, height: 220, flexShrink: 0 }}>
          <span className="cover-icon">📖</span>
          <div className="cover-title">{book.titre}</div>
        </div>
        <div style={{ flex: 1, minWidth: 240 }}>
          <h1>{book.titre}</h1>
          <p style={{ color: "var(--muted)", marginBottom: 4 }}>{book.auteurs}</p>
          <p style={{ color: "var(--muted)", marginBottom: 8, fontSize: "0.85rem" }}>
            {book.categories} {book.annee_publication ? `— ${book.annee_publication}` : ""} {book.cote ? `— Cote ${book.cote}` : ""}
          </p>
          <p className="stars" style={{ marginBottom: 12 }}>
            {starsText(book.note_moyenne)} ({book.note_moyenne ?? "—"}) · {book.nb_avis || 0} avis
          </p>
          <p style={{ marginBottom: 16 }}>{book.description}</p>
          <span className={`availability ${disponible ? "yes" : "no"}`}>
            {disponible ? `${book.nb_exemplaires_dispo} exemplaire(s) disponible(s)` : "Indisponible"}
          </span>

          {user ? (
            <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
              <button className="btn btn-stamp" disabled={!disponible || actionLoading} onClick={handleLoan}>
                Emprunter
              </button>
              <button className="btn btn-outline" disabled={disponible || actionLoading} onClick={handleReserve}>
                Réserver
              </button>
            </div>
          ) : (
            <p style={{ marginTop: 18, color: "var(--muted)" }}>Connectez-vous pour emprunter ou réserver.</p>
          )}
        </div>
      </div>

      <section>
        <h2>Avis des lecteurs</h2>
        {reviews.length === 0 && <p style={{ color: "var(--muted)" }}>Aucun avis pour le moment.</p>}
        {reviews.map((r) => (
          <div key={r.id_avis} className="card" style={{ padding: 16, marginBottom: 10 }}>
            <p className="stars">{starsText(r.note)}</p>
            <p>{r.commentaire}</p>
            <p style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
              {r.nom_utilisateur} — {formatDate(r.date_avis)}
            </p>
          </div>
        ))}

        {user && (
          <form onSubmit={handleReviewSubmit} className="card" style={{ padding: 16, marginTop: 16 }}>
            <div className="form-group">
              <label>Votre note</label>
              <select
                value={newReview.note}
                onChange={(e) => setNewReview({ ...newReview, note: Number(e.target.value) })}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} étoile{n > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Commentaire</label>
              <textarea
                rows={3}
                value={newReview.commentaire}
                onChange={(e) => setNewReview({ ...newReview, commentaire: e.target.value })}
              />
            </div>
            <button className="btn btn-stamp" type="submit">
              Publier mon avis
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
