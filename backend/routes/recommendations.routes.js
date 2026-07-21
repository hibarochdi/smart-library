const express = require("express");
const pool = require("../config/db");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

// GET /api/recommandations — Recommandations personnalisées pour l'utilisateur connecté
// Logique : score = 3 x (catégorie préférée) + 2 x (occurrences dans l'historique d'emprunts) + note moyenne du livre
router.get("/", requireAuth, async (req, res) => {
  try {
    const [preferences] = await pool.query(
      "SELECT id_categorie FROM preference_utilisateur WHERE id_utilisateur = ?",
      [req.user.id]
    );
    const prefIds = preferences.map((p) => p.id_categorie);

    const [historyRows] = await pool.query(
      `SELECT lc.id_categorie, COUNT(*) AS occurrences
       FROM emprunt e
       JOIN livre_categorie lc ON lc.id_livre = e.id_livre
       WHERE e.id_utilisateur = ?
       GROUP BY lc.id_categorie`,
      [req.user.id]
    );
    const historyMap = Object.fromEntries(historyRows.map((h) => [h.id_categorie, h.occurrences]));

    const [candidates] = await pool.query(
      `SELECT l.*,
        GROUP_CONCAT(DISTINCT a.nom SEPARATOR ', ') AS auteurs,
        GROUP_CONCAT(DISTINCT c.id_categorie) AS categorie_ids,
        GROUP_CONCAT(DISTINCT c.nom SEPARATOR ', ') AS categories,
        ROUND(AVG(av.note), 1) AS note_moyenne
      FROM livre l
      LEFT JOIN livre_auteur la ON la.id_livre = l.id_livre
      LEFT JOIN auteur a ON a.id_auteur = la.id_auteur
      LEFT JOIN livre_categorie lc ON lc.id_livre = l.id_livre
      LEFT JOIN categorie c ON c.id_categorie = lc.id_categorie
      LEFT JOIN avis av ON av.id_livre = l.id_livre
      WHERE l.id_livre NOT IN (SELECT id_livre FROM emprunt WHERE id_utilisateur = ?)
      GROUP BY l.id_livre`,
      [req.user.id]
    );

    const scored = candidates
      .map((book) => {
        const catIds = (book.categorie_ids || "").split(",").filter(Boolean).map(Number);
        let score = 0;
        catIds.forEach((id) => {
          if (prefIds.includes(id)) score += 3;
          if (historyMap[id]) score += historyMap[id] * 2;
        });
        score += Number(book.note_moyenne) || 0;
        return { ...book, score };
      })
      .filter((b) => b.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    res.json(scored);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

module.exports = router;
