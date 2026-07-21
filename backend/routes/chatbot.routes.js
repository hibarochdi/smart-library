const express = require("express");
const pool = require("../config/db");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

// ------------------------------------------------------------------
// Utilitaires texte
// ------------------------------------------------------------------
function normaliser(texte) {
  return (texte || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // enlève les accents
}

const STOPWORDS = new Set([
  "le", "la", "les", "un", "une", "des", "de", "du", "et", "ou", "a", "au", "aux",
  "je", "tu", "il", "elle", "nous", "vous", "ils", "elles", "me", "te", "se", "ce", "cette",
  "qui", "que", "quoi", "dont", "pour", "par", "sur", "dans", "avec", "sans",
  "tres", "peux", "peut", "veux", "veut", "aimerais", "voudrais", "voudrai",
  "svp", "merci", "bonjour", "salut", "moi", "quel", "quelle", "quels", "quelles",
  "similaire", "similaires", "livre", "livres", "conseiller", "conseille",
  "recommande", "recommander", "cherche", "chercher", "trouve", "trouver",
  "emprunter", "emprunt", "reserver", "reservation", "disponible", "dispo",
  "rendre", "retourner", "retour", "noter", "avis", "commentaire",
]);

function extraireMotsCles(message) {
  return normaliser(message)
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((mot) => mot.length > 2 && !STOPWORDS.has(mot));
}

function formatDate(d) {
  if (!d) return "date inconnue";
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}

// ------------------------------------------------------------------
// Recherche d'un livre mentionné dans le message (par titre/auteur/mots-clés)
// ------------------------------------------------------------------
async function trouverLivreMentionne(message) {
  const [books] = await pool.query(
    `SELECT l.id_livre, l.titre, l.nb_exemplaires_dispo, l.nb_exemplaires_total,
      GROUP_CONCAT(DISTINCT a.nom SEPARATOR ', ') AS auteurs
    FROM livre l
    LEFT JOIN livre_auteur la ON la.id_livre = l.id_livre
    LEFT JOIN auteur a ON a.id_auteur = la.id_auteur
    GROUP BY l.id_livre`
  );

  const motsCles = extraireMotsCles(message);
  if (motsCles.length === 0) return null;

  let meilleur = null;
  let meilleurScore = 0;
  for (const b of books) {
    const champ = normaliser(`${b.titre} ${b.auteurs || ""}`);
    let score = 0;
    motsCles.forEach((mot) => {
      if (champ.includes(mot)) score += 1;
    });
    if (score > meilleurScore) {
      meilleurScore = score;
      meilleur = b;
    }
  }
  return meilleurScore > 0 ? meilleur : null;
}

// ------------------------------------------------------------------
// Intention : recommandation / découverte (recherche dans le catalogue)
// ------------------------------------------------------------------
async function intentRecommandation(message, userId) {
  const [books] = await pool.query(
    `SELECT l.titre,
      GROUP_CONCAT(DISTINCT a.nom SEPARATOR ', ') AS auteurs,
      GROUP_CONCAT(DISTINCT c.nom SEPARATOR ', ') AS categories,
      l.nb_exemplaires_dispo, ROUND(AVG(av.note), 1) AS note_moyenne
    FROM livre l
    LEFT JOIN livre_auteur la ON la.id_livre = l.id_livre
    LEFT JOIN auteur a ON a.id_auteur = la.id_auteur
    LEFT JOIN livre_categorie lc ON lc.id_livre = l.id_livre
    LEFT JOIN categorie c ON c.id_categorie = lc.id_categorie
    LEFT JOIN avis av ON av.id_livre = l.id_livre
    GROUP BY l.id_livre`
  );

  const [preferences] = await pool.query(
    `SELECT c.nom FROM preference_utilisateur p JOIN categorie c ON c.id_categorie = p.id_categorie WHERE p.id_utilisateur = ?`,
    [userId]
  );
  const categoriesPreferees = preferences.map((p) => normaliser(p.nom));
  const motsCles = extraireMotsCles(message);

  const scored = books.map((b) => {
    const champTexte = normaliser(`${b.titre} ${b.auteurs || ""} ${b.categories || ""}`);
    let score = 0;
    motsCles.forEach((mot) => {
      if (champTexte.includes(mot)) score += 3;
    });
    normaliser(b.categories || "").split(",").map((c) => c.trim()).forEach((cat) => {
      if (categoriesPreferees.includes(cat)) score += 2;
    });
    if (b.nb_exemplaires_dispo > 0) score += 1;
    if (b.note_moyenne) score += Number(b.note_moyenne) / 5;
    return { ...b, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const meilleurScore = scored[0]?.score || 0;
  const suggestions = meilleurScore > 0 ? scored.slice(0, 3) : scored.filter((b) => b.nb_exemplaires_dispo > 0).slice(0, 3);

  if (suggestions.length === 0) {
    return "Je n'ai trouvé aucun livre correspondant dans le catalogue pour le moment. Essaie avec un autre titre, auteur ou genre !";
  }

  const lignes = suggestions.map((b) => {
    const dispo = b.nb_exemplaires_dispo > 0 ? "disponible" : "actuellement indisponible";
    const note = b.note_moyenne ? ` (note ${b.note_moyenne}/5)` : "";
    return `📖 "${b.titre}" — ${b.auteurs || "auteur inconnu"}, ${b.categories || "non classé"} — ${dispo}${note}`;
  });

  return meilleurScore > 0
    ? `Voici ce que je te recommande :\n\n${lignes.join("\n")}`
    : `Je n'ai trouvé aucun livre correspondant précisément à ta demande. Voici toutefois quelques suggestions populaires en attendant :\n\n${lignes.join("\n")}`;
}

// ------------------------------------------------------------------
// Intentions : emprunts
// ------------------------------------------------------------------
async function intentDisponibilite(message) {
  const livre = await trouverLivreMentionne(message);
  if (!livre) return "Précise le titre ou l'auteur du livre que tu veux vérifier, et je regarde sa disponibilité !";
  return livre.nb_exemplaires_dispo > 0
    ? `📖 "${livre.titre}" est disponible : ${livre.nb_exemplaires_dispo}/${livre.nb_exemplaires_total} exemplaire(s) en rayon.`
    : `📖 "${livre.titre}" est actuellement indisponible (0/${livre.nb_exemplaires_total} exemplaire). Tu peux le réserver pour être prévenu dès son retour !`;
}

async function intentEmprunter(message) {
  const livre = await trouverLivreMentionne(message);
  if (!livre) return "Dis-moi quel livre tu veux emprunter et je vérifie s'il est disponible.";
  if (livre.nb_exemplaires_dispo > 0) {
    return `📖 "${livre.titre}" est disponible ! Rends-toi sur sa fiche livre et clique sur "Emprunter" pour confirmer l'emprunt.`;
  }
  return `📖 "${livre.titre}" n'a plus d'exemplaire disponible en ce moment. Tu peux le réserver depuis sa fiche pour être notifié dès qu'il revient.`;
}

async function intentQuandRendre(userId) {
  const [emprunts] = await pool.query(
    `SELECT l.titre, e.date_retour_prevue
     FROM emprunt e JOIN livre l ON l.id_livre = e.id_livre
     WHERE e.id_utilisateur = ? AND e.date_retour_effective IS NULL
     ORDER BY e.date_retour_prevue ASC`,
    [userId]
  );
  if (emprunts.length === 0) return "Tu n'as actuellement aucun livre emprunté en cours.";
  const lignes = emprunts.map((e) => `📖 "${e.titre}" — à rendre avant le ${formatDate(e.date_retour_prevue)}`);
  return `Voici tes emprunts en cours :\n\n${lignes.join("\n")}`;
}

function intentCommentRetourner() {
  return "Pour retourner un livre, ramène-le simplement au comptoir de la bibliothèque avec ta carte de membre. Le bibliothécaire enregistrera le retour dans le système. Pense à vérifier la date limite dans ton historique pour éviter les frais de retard.";
}

// ------------------------------------------------------------------
// Intentions : réservation
// ------------------------------------------------------------------
async function intentReserver(message) {
  const livre = await trouverLivreMentionne(message);
  if (!livre) return "Précise le livre que tu veux réserver et je te dis comment procéder.";
  if (livre.nb_exemplaires_dispo > 0) {
    return `📖 "${livre.titre}" est déjà disponible tout de suite — pas besoin de réserver, tu peux l'emprunter directement depuis sa fiche !`;
  }
  return `📖 "${livre.titre}" est complet en ce moment. Rends-toi sur sa fiche et clique sur "Réserver" : tu seras notifié dès qu'un exemplaire se libère.`;
}

async function intentDejaReserve(message, userId) {
  const livre = await trouverLivreMentionne(message);
  if (!livre) return "Précise le titre du livre pour que je vérifie son statut de réservation.";
  const [mesReservations] = await pool.query(
    `SELECT statut FROM reservation WHERE id_utilisateur = ? AND id_livre = ? AND statut IN ('en_attente','disponible') ORDER BY date_reservation DESC LIMIT 1`,
    [userId, livre.id_livre]
  );
  if (mesReservations.length > 0) {
    const statut = mesReservations[0].statut === "disponible" ? "disponible pour toi dès maintenant" : "en attente";
    return `Tu as déjà une réservation ${statut} pour "${livre.titre}".`;
  }
  const [total] = await pool.query(
    `SELECT COUNT(*) AS nb FROM reservation WHERE id_livre = ? AND statut = 'en_attente'`,
    [livre.id_livre]
  );
  const nbEnAttente = total[0]?.nb || 0;
  return nbEnAttente > 0
    ? `Tu n'as pas encore réservé "${livre.titre}", mais ${nbEnAttente} autre(s) personne(s) l'ont déjà réservé avant toi.`
    : `Personne n'a encore réservé "${livre.titre}" — tu peux être le premier si tu veux !`;
}

// ------------------------------------------------------------------
// Intentions : compte utilisateur
// ------------------------------------------------------------------
function intentCreerCompte() {
  return "Pour créer un compte, clique sur \"S'inscrire\" en haut de la page d'accueil et renseigne ton nom, ton email et un mot de passe. Tu pourras ensuite emprunter et réserver des livres.";
}

function intentMotDePasseOublie() {
  return "Si tu as oublié ton mot de passe, utilise le lien \"Mot de passe oublié\" sur la page de connexion. Pour des raisons de sécurité, je ne peux pas réinitialiser ton mot de passe directement depuis ce chat.";
}

function intentModifierProfil() {
  return "Tu peux modifier tes informations (nom, email, préférences de lecture) depuis la page \"Mon Compte\", accessible depuis le menu en haut à droite.";
}

async function intentHistorique(userId) {
  const [emprunts] = await pool.query(
    `SELECT l.titre, e.date_emprunt, e.date_retour_effective
     FROM emprunt e JOIN livre l ON l.id_livre = e.id_livre
     WHERE e.id_utilisateur = ?
     ORDER BY e.date_emprunt DESC LIMIT 10`,
    [userId]
  );
  if (emprunts.length === 0) return "Tu n'as encore emprunté aucun livre pour le moment.";
  const lignes = emprunts.map((e) => {
    const statut = e.date_retour_effective ? `rendu le ${formatDate(e.date_retour_effective)}` : "toujours en cours";
    return `📖 "${e.titre}" — emprunté le ${formatDate(e.date_emprunt)} (${statut})`;
  });
  return `Voici ton historique récent :\n\n${lignes.join("\n")}`;
}

// ------------------------------------------------------------------
// Intentions : avis
// ------------------------------------------------------------------
function intentCommentNoter() {
  return "Pour noter un livre, va sur sa fiche et clique sur \"Laisser un avis\" : tu pourras lui donner une note sur 5 et ajouter un commentaire. Tu dois avoir emprunté le livre au préalable.";
}

async function intentVoirAvis(message) {
  const livre = await trouverLivreMentionne(message);
  if (!livre) return "Précise le titre du livre dont tu veux voir les avis.";
  const [avis] = await pool.query(
    `SELECT a.note, a.commentaire, u.nom FROM avis a JOIN utilisateur u ON u.id_utilisateur = a.id_utilisateur WHERE a.id_livre = ? ORDER BY a.date_avis DESC LIMIT 5`,
    [livre.id_livre]
  );
  if (avis.length === 0) return `Aucun avis pour l'instant sur "${livre.titre}". Sois le premier à en laisser un !`;
  const lignes = avis.map((a) => `⭐ ${a.note}/5 — ${a.nom}${a.commentaire ? ` : "${a.commentaire}"` : ""}`);
  return `Avis sur "${livre.titre}" :\n\n${lignes.join("\n")}`;
}

// ------------------------------------------------------------------
// Intentions : aide / support / erreurs
// ------------------------------------------------------------------
function intentAide() {
  return "Je suis l'assistant Smart Library ! Je peux t'aider à :\n- trouver ou recommander un livre 📖\n- vérifier la disponibilité d'un livre\n- suivre tes emprunts et réservations\n- consulter ton historique\n- voir ou laisser des avis\nDemande-moi simplement ce dont tu as besoin !";
}

function intentErreurSite() {
  return "Désolé pour la gêne ! Essaie de rafraîchir la page. Si le problème persiste, contacte le support de la bibliothèque en précisant ce que tu essayais de faire, ça nous aidera à résoudre le souci rapidement.";
}

function intentCompteBloque() {
  return "Si ton compte semble bloqué, contacte un administrateur de la bibliothèque avec ton nom et ton email associé au compte — lui seul peut vérifier et débloquer ton accès.";
}

async function intentErreurEmprunt(message) {
  const livre = await trouverLivreMentionne(message);
  if (livre && livre.nb_exemplaires_dispo === 0) {
    return `Ça ne fonctionne probablement pas car "${livre.titre}" n'a plus d'exemplaire disponible. Tu peux le réserver pour être notifié dès son retour.`;
  }
  return "Si tu n'arrives pas à emprunter un livre, vérifie que tu es bien connecté à ton compte, et que le livre a des exemplaires disponibles. Si le souci persiste, contacte le support.";
}

// ------------------------------------------------------------------
// Détection d'intention (par ordre de priorité)
// ------------------------------------------------------------------
const INTENTS = [
  { test: /compte bloque|compte suspendu/, handler: () => intentCompteBloque() },
  { test: /n.?arrive pas a emprunter|impossible d.?emprunter|je ne peux pas emprunter/, handler: (msg) => intentErreurEmprunt(msg) },
  { test: /site ne marche pas|bug|ca ne marche pas|probleme technique/, handler: () => intentErreurSite() },

  { test: /mot de passe|password oublie/, handler: () => intentMotDePasseOublie() },
  { test: /creer un compte|comment m.?inscrire|inscription/, handler: () => intentCreerCompte() },
  { test: /modifier (mes|mon)|changer (mes|mon)|mettre a jour mon profil|modifier profil/, handler: () => intentModifierProfil() },
  { test: /historique|mes anciens emprunts|mes emprunts passes/, handler: (msg, userId) => intentHistorique(userId) },

  { test: /comment noter|comment donner (un avis|une note)/, handler: () => intentCommentNoter() },
  { test: /voir les avis|quels sont les avis|avis sur/, handler: (msg) => intentVoirAvis(msg) },

  { test: /deja reserve|est ce que ce livre est reserve/, handler: (msg, userId) => intentDejaReserve(msg, userId) },
  { test: /reserver/, handler: (msg) => intentReserver(msg) },

  { test: /quand.*rendre|oublie la date|date de retour/, handler: (msg, userId) => intentQuandRendre(userId) },
  { test: /comment retourner|rendre un livre/, handler: () => intentCommentRetourner() },
  { test: /disponible|dispo/, handler: (msg) => intentDisponibilite(msg) },
  { test: /emprunter/, handler: (msg) => intentEmprunter(msg) },

  { test: /^(bonjour|salut|slt|hello|coucou)\b/, handler: () => "Bonjour ! Je suis l'assistant Smart Library. Demande-moi de te conseiller un livre, ou pose-moi une question sur tes emprunts, réservations ou ton compte." },
  { test: /aide|comment ca marche|comment fonctionne|que puis je faire/, handler: () => intentAide() },
];

function detecterIntention(message) {
  const texte = normaliser(message);
  for (const intent of INTENTS) {
    if (intent.test.test(texte)) return intent.handler;
  }
  return null;
}

// ------------------------------------------------------------------
// Route principale
// ------------------------------------------------------------------
router.post("/", requireAuth, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: "Le message est requis." });

    const handler = detecterIntention(message);
    const reply = handler
      ? await handler(message, req.user.id)
      : await intentRecommandation(message, req.user.id);

    res.json({ reply });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
});

module.exports = router;