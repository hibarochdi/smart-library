const express = require("express");
const pool = require("../config/db");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

// POST /api/reservations — Réserver un livre indisponible
router.post("/", requireAuth, async (req, res) => {
  try {
    const { id_livre } = req.body;

    const [existing] = await pool.query(
      "SELECT id_reservation FROM reservation WHERE id_utilisateur = ? AND id_livre = ? AND statut = 'en_attente'",
      [req.user.id, id_livre]
    );
    if (existing.length) return res.status(409).json({ message: "Vous êtes déjà dans la file d'attente pour ce livre." });

    await pool.query("INSERT INTO reservation (id_utilisateur, id_livre) VALUES (?, ?)", [req.user.id, id_livre]);
    res.status(201).json({ message: "Réservation enregistrée." });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

// DELETE /api/reservations/:id — Annuler une réservation
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    await pool.query(
      "UPDATE reservation SET statut = 'annulee' WHERE id_reservation = ? AND id_utilisateur = ?",
      [req.params.id, req.user.id]
    );
    res.json({ message: "Réservation annulée." });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

// GET /api/reservations/mes-reservations — Mes réservations + position dans la file
router.get("/mes-reservations", requireAuth, async (req, res) => {
  try {
    const [mine] = await pool.query(
      `SELECT r.*, l.titre, l.cote
       FROM reservation r JOIN livre l ON l.id_livre = r.id_livre
       WHERE r.id_utilisateur = ? AND r.statut = 'en_attente'
       ORDER BY r.date_reservation ASC`,
      [req.user.id]
    );

    const withPosition = await Promise.all(
      mine.map(async (res_) => {
        const [queue] = await pool.query(
          `SELECT id_reservation FROM reservation WHERE id_livre = ? AND statut = 'en_attente' ORDER BY date_reservation ASC`,
          [res_.id_livre]
        );
        const position = queue.findIndex((q) => q.id_reservation === res_.id_reservation) + 1;
        return { ...res_, position, taille_file: queue.length };
      })
    );

    res.json(withPosition);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

module.exports = router;
