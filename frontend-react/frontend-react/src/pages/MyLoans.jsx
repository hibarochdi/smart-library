import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../lib/api.js";
import { useToast } from "../context/ToastContext.jsx";
import { formatDate } from "../lib/format.js";
import { ListRowsSkeleton } from "../components/Skeletons.jsx";

export default function MyLoans() {
  const showToast = useToast();
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function load() {
    setLoading(true);
    apiRequest("/emprunts/mes-emprunts", { auth: true })
      .then((data) => setLoans(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleReturn(id_emprunt) {
    try {
      await apiRequest(`/emprunts/${id_emprunt}/retour`, { method: "PUT", auth: true });
      showToast("Livre rendu, merci !");
      load();
    } catch (err) {
      showToast(err.message);
    }
  }

  return (
    <div>
      <h1 style={{ marginBottom: 20 }}>Mes emprunts</h1>
      {loading && <ListRowsSkeleton />}
      {error && <p className="error-msg">{error}</p>}
      {!loading && loans.length === 0 && <p style={{ color: "var(--muted)" }}>Vous n'avez aucun emprunt en cours.</p>}

      {loans.map((l) => {
        const late = !l.date_retour_effective && new Date(l.date_retour_prevue) < new Date();
        return (
          <div key={l.id_emprunt} className="card" style={{ padding: 18, marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div>
              <Link to={`/livres/${l.id_livre}`} style={{ fontWeight: 700 }}>
                {l.titre}
              </Link>
              <p style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                Emprunté le {formatDate(l.date_emprunt)} — à rendre le {formatDate(l.date_retour_prevue)}
                {late && <span style={{ color: "var(--stamp)", fontWeight: 700 }}> (en retard)</span>}
              </p>
            </div>
            {!l.date_retour_effective ? (
              <button className="btn btn-outline" onClick={() => handleReturn(l.id_emprunt)}>
                Marquer comme rendu
              </button>
            ) : (
              <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>Rendu le {formatDate(l.date_retour_effective)}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
