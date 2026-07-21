const crypto = require("crypto");

// Stockage en mémoire des challenges captcha en cours.
// Limite connue : ça se réinitialise si le serveur redémarre, et ne fonctionnerait pas
// tel quel avec plusieurs instances du serveur en parallèle (load balancing). Suffisant
// pour ce projet ; en production on utiliserait plutôt Redis ou une table dédiée.
const challenges = new Map();

const DUREE_VALIDITE_MS = 5 * 60 * 1000; // 5 minutes

function nettoyerChallengesExpires() {
  const maintenant = Date.now();
  for (const [id, challenge] of challenges.entries()) {
    if (maintenant > challenge.expiresAt) challenges.delete(id);
  }
}

function genererCaptcha() {
  nettoyerChallengesExpires();
  const a = Math.floor(Math.random() * 8) + 1;
  const b = Math.floor(Math.random() * 8) + 1;
  const id = crypto.randomUUID();
  challenges.set(id, { reponse: a + b, expiresAt: Date.now() + DUREE_VALIDITE_MS });
  return { captchaId: id, question: `Combien font ${a} + ${b} ?` };
}

function verifierCaptcha(id, reponseUtilisateur) {
  const challenge = challenges.get(id);
  if (!challenge) return false;
  challenges.delete(id); // usage unique : on ne peut pas rejouer la même réponse
  if (Date.now() > challenge.expiresAt) return false;
  return Number(reponseUtilisateur) === challenge.reponse;
}

module.exports = { genererCaptcha, verifierCaptcha };
