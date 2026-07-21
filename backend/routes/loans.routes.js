const express = require("express");
const pool = require("../config/db");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();
const DUREE_EMPRUNT_JOURS = 21;

// POST /api/emprunts — Emprunter un livre
router.post("/", requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { id_livre } = req.body;
    await conn.beginTransaction();

    const [rows] = await conn.query("SELECT nb_exemplaires_dispo FROM livre WHERE id_livre = ? FOR UPDATE", [id_livre]);
    if (rows.length === 0) { await conn.rollback(); return res.status(404).json({ message: "Livre introuvable." }); }
    if (rows[0].nb_exemplaires_dispo < 1) { await conn.rollback(); return res.status(400).json({ message: "Aucun exemplaire disponible." }); }

    const dateRetourPrevue = new Date();
    dateRetourPrevue.setDate(dateRetourPrevue.getDate() + DUREE_EMPRUNT_JOURS);

    await conn.query(
      "INSERT INTO emprunt (id_utilisateur, id_livre, date_retour_prevue) VALUES (?, ?, ?)",
      [req.user.id, id_livre, dateRetourPrevue]
    );
    await conn.query("UPDATE livre SET nb_exemplaires_dispo = nb_exemplaires_dispo - 1 WHERE id_livre = ?", [id_livre]);

    await conn.commit();
    res.status(201).json({ message: "Emprunt enregistré.", date_retour_prevue: dateRetourPrevue });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  } finally {
    conn.release();
  }
});

// PUT /api/emprunts/:id/retour — Retourner un livre
router.put("/:id/retour", requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query("SELECT * FROM emprunt WHERE id_emprunt = ? AND id_utilisateur = ?", [req.params.id, req.user.id]);
    if (rows.length === 0) { await conn.rollback(); return res.status(404).json({ message: "Emprunt introuvable." }); }
    if (rows[0].date_retour_effective) { await conn.rollback(); return res.status(400).json({ message: "Ce livre a déjà été retourné." }); }

    await conn.query("UPDATE emprunt SET date_retour_effective = NOW() WHERE id_emprunt = ?", [req.params.id]);
    await conn.query("UPDATE livre SET nb_exemplaires_dispo = nb_exemplaires_dispo + 1 WHERE id_livre = ?", [rows[0].id_livre]);

    await conn.commit();
    res.json({ message: "Livre retourné, merci !" });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  } finally {
    conn.release();
  }
});

// GET /api/emprunts/mes-emprunts — Historique + emprunts en cours de l'utilisateur connecté
router.get("/mes-emprunts", requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT e.*, l.titre, l.cote
       FROM emprunt e JOIN livre l ON l.id_livre = e.id_livre
       WHERE e.id_utilisateur = ?
       ORDER BY e.date_emprunt DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

module.exports = router;
