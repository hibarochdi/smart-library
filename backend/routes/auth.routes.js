const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { requireAuth } = require("../middleware/auth.middleware");
const { genererCaptcha, verifierCaptcha } = require("../utils/captcha");

const router = express.Router();

// Seuils de sécurité (section 4 du cahier des charges — AuthFailures)
const MAX_TENTATIVES = 5; // au-delà : compte verrouillé
const SEUIL_CAPTCHA = 3; // au-delà : captcha obligatoire
const DUREE_VERROUILLAGE_MIN = 15;

// GET /api/auth/captcha — Génère un nouveau challenge captcha (calcul mental)
router.get("/captcha", (req, res) => {
  res.json(genererCaptcha());
});

// POST /api/auth/register — Inscription
router.post("/register", async (req, res) => {
  try {
    const { nom, email, mot_de_passe, role } = req.body;
    if (!nom || !email || !mot_de_passe) {
      return res.status(400).json({ message: "Tous les champs sont requis." });
    }

    const [existing] = await pool.query("SELECT id_utilisateur FROM utilisateur WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "Cet email est déjà utilisé." });
    }

    const hash = await bcrypt.hash(mot_de_passe, 10);
    const roleFinal = ["etudiant", "enseignant", "lecteur"].includes(role) ? role : "lecteur";

    const [result] = await pool.query(
      "INSERT INTO utilisateur (nom, email, mot_de_passe, role) VALUES (?, ?, ?, ?)",
      [nom, email, hash, roleFinal]
    );

    const user = { id: result.insertId, nom, email, role: roleFinal };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

    res.status(201).json({ token, user });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

// POST /api/auth/login — Connexion, avec verrouillage progressif + captcha
router.post("/login", async (req, res) => {
  try {
    const { email, mot_de_passe, captchaId, captchaReponse } = req.body;

    const [rows] = await pool.query("SELECT * FROM utilisateur WHERE email = ?", [email]);
    if (rows.length === 0) {
      // Message volontairement générique : ne pas révéler si l'email existe ou non
      return res.status(401).json({ message: "Identifiants incorrects." });
    }
    const dbUser = rows[0];

    // 1. Le compte est-il actuellement verrouillé ?
    if (dbUser.verrouille_jusqua && new Date(dbUser.verrouille_jusqua) > new Date()) {
      const minutesRestantes = Math.ceil((new Date(dbUser.verrouille_jusqua) - new Date()) / 60000);
      return res.status(423).json({
        message: `Compte temporairement verrouillé suite à plusieurs échecs. Réessayez dans ${minutesRestantes} minute(s).`,
      });
    }

    // 2. Le captcha est-il exigé (trop de tentatives échouées récentes) ?
    if (dbUser.tentatives_echouees >= SEUIL_CAPTCHA) {
      if (!captchaId || captchaReponse === undefined || captchaReponse === null) {
        return res.status(400).json({
          message: "Vérification requise avant de continuer.",
          requiresCaptcha: true,
          captcha: genererCaptcha(),
        });
      }
      const captchaValide = verifierCaptcha(captchaId, captchaReponse);
      if (!captchaValide) {
        return res.status(400).json({
          message: "Vérification incorrecte, réessayez.",
          requiresCaptcha: true,
          captcha: genererCaptcha(),
        });
      }
    }

    // 3. Vérification du mot de passe
    const valid = await bcrypt.compare(mot_de_passe, dbUser.mot_de_passe);
    if (!valid) {
      const nouvellesTentatives = dbUser.tentatives_echouees + 1;

      if (nouvellesTentatives >= MAX_TENTATIVES) {
        const verrouilleJusqua = new Date(Date.now() + DUREE_VERROUILLAGE_MIN * 60000);
        await pool.query(
          "UPDATE utilisateur SET tentatives_echouees = 0, verrouille_jusqua = ? WHERE id_utilisateur = ?",
          [verrouilleJusqua, dbUser.id_utilisateur]
        );
        return res.status(423).json({
          message: `Trop de tentatives échouées. Compte verrouillé pendant ${DUREE_VERROUILLAGE_MIN} minutes.`,
        });
      }

      await pool.query("UPDATE utilisateur SET tentatives_echouees = ? WHERE id_utilisateur = ?", [
        nouvellesTentatives,
        dbUser.id_utilisateur,
      ]);

      const reponse = {
        message: `Identifiants incorrects. ${MAX_TENTATIVES - nouvellesTentatives} tentative(s) restante(s) avant verrouillage.`,
      };
      if (nouvellesTentatives >= SEUIL_CAPTCHA) {
        reponse.requiresCaptcha = true;
        reponse.captcha = genererCaptcha();
      }
      return res.status(401).json(reponse);
    }

    // 4. Connexion réussie : on réinitialise le compteur d'échecs
    await pool.query(
      "UPDATE utilisateur SET tentatives_echouees = 0, verrouille_jusqua = NULL WHERE id_utilisateur = ?",
      [dbUser.id_utilisateur]
    );

    const user = { id: dbUser.id_utilisateur, nom: dbUser.nom, email: dbUser.email, role: dbUser.role };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

// GET /api/auth/me — Profil de l'utilisateur connecté + préférences
router.get("/me", requireAuth, async (req, res) => {
  try {
    const [prefs] = await pool.query(
      `SELECT c.id_categorie, c.nom FROM preference_utilisateur p
       JOIN categorie c ON c.id_categorie = p.id_categorie
       WHERE p.id_utilisateur = ?`,
      [req.user.id]
    );
    res.json({ ...req.user, preferences: prefs });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

// PUT /api/auth/preferences — Mettre à jour les catégories préférées
router.put("/preferences", requireAuth, async (req, res) => {
  try {
    const { categorieIds } = req.body;
    await pool.query("DELETE FROM preference_utilisateur WHERE id_utilisateur = ?", [req.user.id]);
    if (Array.isArray(categorieIds) && categorieIds.length > 0) {
      const values = categorieIds.map((id) => [req.user.id, id]);
      await pool.query("INSERT INTO preference_utilisateur (id_utilisateur, id_categorie) VALUES ?", [values]);
    }
    res.json({ message: "Préférences mises à jour." });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

module.exports = router;
