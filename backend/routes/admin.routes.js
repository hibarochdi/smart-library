const express = require("express");
const pool = require("../config/db");
const { requireAuth, requireAdmin } = require("../middleware/auth.middleware");

const router = express.Router();

// Toutes les routes ci-dessous sont réservées à l'administrateur
router.use(requireAuth, requireAdmin);

// GET /api/admin/users — liste de tous les utilisateurs
router.get("/users", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id_utilisateur, nom, email, role, date_inscription FROM utilisateur ORDER BY date_inscription DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

// GET /api/admin/loans — tous les emprunts (toutes personnes confondues)
router.get("/loans", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT e.*, l.titre, u.nom AS nom_utilisateur
       FROM emprunt e
       JOIN livre l ON l.id_livre = e.id_livre
       JOIN utilisateur u ON u.id_utilisateur = e.id_utilisateur
       ORDER BY e.date_emprunt DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

// GET /api/admin/categories — liste des catégories avec leur id (utile pour les formulaires admin)
router.get("/categories", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT id_categorie, nom FROM categorie ORDER BY nom");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

module.exports = router;
