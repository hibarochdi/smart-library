const express = require("express");
const pool = require("../config/db");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

// GET /api/avis/:idLivre — Liste des avis d'un livre
router.get("/:idLivre", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT av.*, u.nom AS nom_utilisateur
       FROM avis av JOIN utilisateur u ON u.id_utilisateur = av.id_utilisateur
       WHERE av.id_livre = ? ORDER BY av.date_avis DESC`,
      [req.params.idLivre]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

// POST /api/avis — Ajouter ou mettre à jour son avis sur un livre
router.post("/", requireAuth, async (req, res) => {
  try {
    const { id_livre, note, commentaire } = req.body;
    if (!note || note < 1 || note > 5) return res.status(400).json({ message: "La note doit être comprise entre 1 et 5." });

    await pool.query(
      `INSERT INTO avis (id_utilisateur, id_livre, note, commentaire)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE note = VALUES(note), commentaire = VALUES(commentaire), date_avis = NOW()`,
      [req.user.id, id_livre, note, commentaire]
    );
    res.status(201).json({ message: "Avis publié." });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

module.exports = router;
