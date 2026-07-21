import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../lib/api.js";
import { useToast } from "../context/ToastContext.jsx";
import { formatDate } from "../lib/format.js";
import { ListRowsSkeleton } from "../components/Skeletons.jsx";

export default function Reservations() {
  const showToast = useToast();
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function load() {
    setLoading(true);
    apiRequest("/reservations/mes-reservations", { auth: true })
      .then((data) => setReservations(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleCancel(id_reservation) {
    try {
      await apiRequest(`/reservations/${id_reservation}`, { method: "DELETE", auth: true });
      showToast("Réservation annulée.");
      load();
    } catch (err) {
      showToast(err.message);
    }
  }

  return (
    <div>
      <h1 style={{ marginBottom: 20 }}>Mes réservations</h1>
      {loading && <ListRowsSkeleton />}
      {error && <p className="error-msg">{error}</p>}
      {!loading && reservations.length === 0 && (
        <p style={{ color: "var(--muted)" }}>Vous n'avez aucune réservation active.</p>
      )}

      {reservations.map((r) => (
        <div
          key={r.id_reservation}
          className="card"
          style={{ padding: 18, marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}
        >
          <div>
            <Link to={`/livres/${r.id_livre}`} style={{ fontWeight: 700 }}>
              {r.titre}
            </Link>
            <p style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
              Réservé le {formatDate(r.date_reservation)} — position {r.position}/{r.taille_file} dans la file
            </p>
          </div>
          <button className="btn btn-outline" onClick={() => handleCancel(r.id_reservation)}>
            Annuler
          </button>
        </div>
      ))}
    </div>
  );
}
