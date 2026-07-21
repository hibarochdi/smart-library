const express = require("express");
const pool = require("../config/db");
const { requireAuth, requireAdmin } = require("../middleware/auth.middleware");

const router = express.Router();

// GET /api/livres?recherche=&champ=titre|auteur|categorie&categorie=
router.get("/", async (req, res) => {
  try {
    const { recherche, champ = "titre", categorie } = req.query;

    let sql = `
      SELECT l.*, 
        GROUP_CONCAT(DISTINCT a.nom SEPARATOR ', ') AS auteurs,
        GROUP_CONCAT(DISTINCT c.nom SEPARATOR ', ') AS categories,
        ROUND(AVG(av.note), 1) AS note_moyenne,
        COUNT(DISTINCT av.id_avis) AS nb_avis
      FROM livre l
      LEFT JOIN livre_auteur la ON la.id_livre = l.id_livre
      LEFT JOIN auteur a ON a.id_auteur = la.id_auteur
      LEFT JOIN livre_categorie lc ON lc.id_livre = l.id_livre
      LEFT JOIN categorie c ON c.id_categorie = lc.id_categorie
      LEFT JOIN avis av ON av.id_livre = l.id_livre
    `;
    const conditions = [];
    const params = [];

    if (categorie) {
      conditions.push(`l.id_livre IN (SELECT id_livre FROM livre_categorie lc2 JOIN categorie c2 ON c2.id_categorie = lc2.id_categorie WHERE c2.nom = ?)`);
      params.push(categorie);
    }
    if (recherche) {
      if (champ === "auteur") {
        conditions.push(`l.id_livre IN (SELECT id_livre FROM livre_auteur la2 JOIN auteur a2 ON a2.id_auteur = la2.id_auteur WHERE a2.nom LIKE ?)`);
        params.push(`%${recherche}%`);
      } else if (champ === "categorie") {
        conditions.push(`l.id_livre IN (SELECT id_livre FROM livre_categorie lc3 JOIN categorie c3 ON c3.id_categorie = lc3.id_categorie WHERE c3.nom LIKE ?)`);
        params.push(`%${recherche}%`);
      } else {
        conditions.push(`l.titre LIKE ?`);
        params.push(`%${recherche}%`);
      }
    }

    if (conditions.length) sql += " WHERE " + conditions.join(" AND ");
    sql += " GROUP BY l.id_livre ORDER BY l.date_ajout DESC";

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

// GET /api/livres/:id — détail d'un livre
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT l.*,
        GROUP_CONCAT(DISTINCT a.nom SEPARATOR ', ') AS auteurs,
        GROUP_CONCAT(DISTINCT c.nom SEPARATOR ', ') AS categories,
        ROUND(AVG(av.note), 1) AS note_moyenne,
        COUNT(DISTINCT av.id_avis) AS nb_avis
      FROM livre l
      LEFT JOIN livre_auteur la ON la.id_livre = l.id_livre
      LEFT JOIN auteur a ON a.id_auteur = la.id_auteur
      LEFT JOIN livre_categorie lc ON lc.id_livre = l.id_livre
      LEFT JOIN categorie c ON c.id_categorie = lc.id_categorie
      LEFT JOIN avis av ON av.id_livre = l.id_livre
      WHERE l.id_livre = ?
      GROUP BY l.id_livre`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: "Livre introuvable." });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

// POST /api/livres — Ajouter un livre (admin uniquement)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { titre, description, annee_publication, cote, nb_exemplaires_total, auteurs = [], categorieIds = [] } = req.body;
    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO livre (titre, description, annee_publication, cote, nb_exemplaires_total, nb_exemplaires_dispo)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [titre, description, annee_publication, cote, nb_exemplaires_total, nb_exemplaires_total]
    );
    const idLivre = result.insertId;

    for (const nomAuteur of auteurs) {
      let [existing] = await conn.query("SELECT id_auteur FROM auteur WHERE nom = ?", [nomAuteur]);
      let idAuteur;
      if (existing.length) idAuteur = existing[0].id_auteur;
      else {
        const [ins] = await conn.query("INSERT INTO auteur (nom) VALUES (?)", [nomAuteur]);
        idAuteur = ins.insertId;
      }
      await conn.query("INSERT INTO livre_auteur (id_livre, id_auteur) VALUES (?, ?)", [idLivre, idAuteur]);
    }

    for (const idCategorie of categorieIds) {
      await conn.query("INSERT INTO livre_categorie (id_livre, id_categorie) VALUES (?, ?)", [idLivre, idCategorie]);
    }

    await conn.commit();
    res.status(201).json({ message: "Livre ajouté.", id_livre: idLivre });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  } finally {
    conn.release();
  }
});

// PUT /api/livres/:id — Modifier un livre (admin uniquement)
router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { titre, description, annee_publication, cote, nb_exemplaires_total } = req.body;
    await pool.query(
      `UPDATE livre SET titre = ?, description = ?, annee_publication = ?, cote = ?, nb_exemplaires_total = ?
       WHERE id_livre = ?`,
      [titre, description, annee_publication, cote, nb_exemplaires_total, req.params.id]
    );
    res.json({ message: "Livre mis à jour." });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

// DELETE /api/livres/:id — Supprimer un livre (admin uniquement)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    await pool.query("DELETE FROM livre WHERE id_livre = ?", [req.params.id]);
    res.json({ message: "Livre supprimé." });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

module.exports = router;
