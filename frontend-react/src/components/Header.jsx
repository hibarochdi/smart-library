import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { roleLabel } from "../lib/format.js";

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = [{ to: "/", label: "Catalogue" }];
  if (user && user.role !== "admin") {
    links.push({ to: "/mes-emprunts", label: "Mes emprunts" });
    links.push({ to: "/reservations", label: "Réservations" });
    links.push({ to: "/recommandations", label: "Pour vous" });
  }
  if (user && user.role === "admin") {
    links.push({ to: "/admin", label: "Administration" });
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <NavLink to="/" className="logo">
          <span className="icon-box">📖</span> Smart Library
        </NavLink>
        <nav className="main-nav">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        {user ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ textAlign: "right", lineHeight: 1.2 }}>
              <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>{user.nom}</div>
              <div style={{ fontSize: "0.7rem", color: "var(--muted)" }}>{roleLabel(user.role)}</div>
            </div>
            <button
              className="btn btn-outline"
              style={{ padding: "8px 10px" }}
              onClick={() => {
                logout();
                navigate("/");
              }}
            >
              ↩
            </button>
          </div>
        ) : (
          <NavLink to="/login" className="btn btn-stamp">
            Connexion
          </NavLink>
        )}
      </div>
    </header>
  );
}
