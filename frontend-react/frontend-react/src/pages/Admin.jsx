import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api.js";
import { useToast } from "../context/ToastContext.jsx";
import { formatDate, roleLabel } from "../lib/format.js";

const TABS = [
  { id: "books", label: "Livres" },
  { id: "users", label: "Utilisateurs" },
  { id: "loans", label: "Emprunts" },
];

export default function Admin() {
  const [tab, setTab] = useState("books");

  return (
    <div>
      <h1 style={{ marginBottom: 20 }}>Administration</h1>
      <div style={{ display: "flex", gap: 8, marginBottom: 22, borderBottom: "1.5px solid var(--line)" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`btn ${tab === t.id ? "btn-stamp" : "btn-outline"}`}
            style={{ borderRadius: "10px 10px 0 0" }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "books" && <BooksTab />}
      {tab === "users" && <UsersTab />}
      {tab === "loans" && <LoansTab />}
    </div>
  );
}

function BooksTab() {
  const showToast = useToast();
  const [books, setBooks] = useState([]);
  const [editing, setEditing] = useState(null);
  const emptyForm = {
    titre: "",
    description: "",
    annee_publication: "",
    cote: "",
    nb_exemplaires_total: 1,
    auteursText: "", // saisie libre, séparée par des virgules — uniquement à la création
  };
  const [form, setForm] = useState(emptyForm);

  function load() {
    apiRequest("/livres").then(setBooks);
  }
  useEffect(load, []);

  function openNew() {
    setForm(emptyForm);
    setEditing("new");
  }
  function openEdit(b) {
    setForm({
      titre: b.titre,
      description: b.description || "",
      annee_publication: b.annee_publication || "",
      cote: b.cote || "",
      nb_exemplaires_total: b.nb_exemplaires_total,
      auteursText: "",
    });
    setEditing(b.id_livre);
  }

  async function handleSave(e) {
    e.preventDefault();
    try {
      if (editing === "new") {
        const auteurs = form.auteursText
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean);
        await apiRequest("/livres", {
          method: "POST",
          auth: true,
          body: {
            titre: form.titre,
            description: form.description,
            annee_publication: form.annee_publication || null,
            cote: form.cote,
            nb_exemplaires_total: Number(form.nb_exemplaires_total),
            auteurs,
            categorieIds: [], // pas d'endpoint listant les id_categorie dans le formulaire pour l'instant
          },
        });
        showToast("Livre ajouté.");
      } else {
        await apiRequest(`/livres/${editing}`, {
          method: "PUT",
          auth: true,
          body: {
            titre: form.titre,
            description: form.description,
            annee_publication: form.annee_publication || null,
            cote: form.cote,
            nb_exemplaires_total: Number(form.nb_exemplaires_total),
          },
        });
        showToast("Livre mis à jour.");
      }
      setEditing(null);
      load();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Supprimer ce livre ?")) return;
    try {
      await apiRequest(`/livres/${id}`, { method: "DELETE", auth: true });
      showToast("Livre supprimé.");
      load();
    } catch (err) {
      showToast(err.message);
    }
  }

  return (
    <div>
      <button className="btn btn-stamp" onClick={openNew} style={{ marginBottom: 16 }}>
        + Ajouter un livre
      </button>

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ textAlign: "left", borderBottom: "2px solid var(--line)" }}>
            <th style={{ padding: 8 }}>Titre</th>
            <th style={{ padding: 8 }}>Auteurs</th>
            <th style={{ padding: 8 }}>Exemplaires</th>
            <th style={{ padding: 8 }}></th>
          </tr>
        </thead>
        <tbody>
          {books.map((b) => (
            <tr key={b.id_livre} style={{ borderBottom: "1px solid var(--line)" }}>
              <td style={{ padding: 8 }}>{b.titre}</td>
              <td style={{ padding: 8 }}>{b.auteurs}</td>
              <td style={{ padding: 8 }}>
                {b.nb_exemplaires_dispo}/{b.nb_exemplaires_total}
              </td>
              <td style={{ padding: 8, display: "flex", gap: 6 }}>
                <button className="btn btn-outline" onClick={() => openEdit(b)}>
                  Modifier
                </button>
                <button className="btn btn-outline" onClick={() => handleDelete(b.id_livre)}>
                  Supprimer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: 14 }}>{editing === "new" ? "Nouveau livre" : "Modifier le livre"}</h2>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Titre</label>
                <input required value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} />
              </div>
              {editing === "new" && (
                <div className="form-group">
                  <label>Auteurs (séparés par des virgules)</label>
                  <input
                    value={form.auteursText}
                    onChange={(e) => setForm({ ...form, auteursText: e.target.value })}
                    placeholder="Victor Hugo, Albert Camus"
                  />
                </div>
              )}
              <div className="form-group">
                <label>Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Année</label>
                  <input
                    type="number"
                    value={form.annee_publication}
                    onChange={(e) => setForm({ ...form, annee_publication: e.target.value })}
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Cote</label>
                  <input value={form.cote} onChange={(e) => setForm({ ...form, cote: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Nombre d'exemplaires (total)</label>
                <input
                  type="number"
                  min={0}
                  value={form.nb_exemplaires_total}
                  onChange={(e) => setForm({ ...form, nb_exemplaires_total: e.target.value })}
                />
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                <button className="btn btn-stamp" type="submit">
                  Enregistrer
                </button>
                <button className="btn btn-outline" type="button" onClick={() => setEditing(null)}>
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function UsersTab() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    apiRequest("/admin/users", { auth: true })
      .then(setUsers)
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return (
      <p className="error-msg">
        {error} — as-tu bien ajouté <code>admin.routes.js</code> à ton backend et monté <code>/api/admin</code> dans
        server.js ?
      </p>
    );
  }

  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead>
        <tr style={{ textAlign: "left", borderBottom: "2px solid var(--line)" }}>
          <th style={{ padding: 8 }}>Nom</th>
          <th style={{ padding: 8 }}>Email</th>
          <th style={{ padding: 8 }}>Rôle</th>
          <th style={{ padding: 8 }}>Inscrit le</th>
        </tr>
      </thead>
      <tbody>
        {users.map((u) => (
          <tr key={u.id_utilisateur} style={{ borderBottom: "1px solid var(--line)" }}>
            <td style={{ padding: 8 }}>{u.nom}</td>
            <td style={{ padding: 8 }}>{u.email}</td>
            <td style={{ padding: 8 }}>{roleLabel(u.role)}</td>
            <td style={{ padding: 8 }}>{formatDate(u.date_inscription)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function LoansTab() {
  const [loans, setLoans] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    apiRequest("/admin/loans", { auth: true })
      .then(setLoans)
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return (
      <p className="error-msg">
        {error} — as-tu bien ajouté <code>admin.routes.js</code> à ton backend et monté <code>/api/admin</code> dans
        server.js ?
      </p>
    );
  }

  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead>
        <tr style={{ textAlign: "left", borderBottom: "2px solid var(--line)" }}>
          <th style={{ padding: 8 }}>Livre</th>
          <th style={{ padding: 8 }}>Lecteur</th>
          <th style={{ padding: 8 }}>Emprunté le</th>
          <th style={{ padding: 8 }}>À rendre le</th>
          <th style={{ padding: 8 }}>Statut</th>
        </tr>
      </thead>
      <tbody>
        {loans.map((l) => {
          const late = !l.date_retour_effective && new Date(l.date_retour_prevue) < new Date();
          return (
            <tr key={l.id_emprunt} style={{ borderBottom: "1px solid var(--line)" }}>
              <td style={{ padding: 8 }}>{l.titre}</td>
              <td style={{ padding: 8 }}>{l.nom_utilisateur}</td>
              <td style={{ padding: 8 }}>{formatDate(l.date_emprunt)}</td>
              <td style={{ padding: 8 }}>{formatDate(l.date_retour_prevue)}</td>
              <td style={{ padding: 8, color: late ? "var(--stamp)" : "inherit", fontWeight: late ? 700 : 400 }}>
                {l.date_retour_effective ? "Rendu" : late ? "En retard" : "En cours"}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
