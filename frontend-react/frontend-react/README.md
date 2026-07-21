# Smart Library — Frontend React (+ PWA installable sur mobile)

Réécriture complète de l'ancien frontend vanilla HTML/JS en **React** (Vite + React Router),
avec la même identité visuelle ("salle de lecture") et les mêmes fonctionnalités : catalogue,
fiche livre, avis, emprunts, réservations, recommandations, chatbot, back-office admin.

## Installation

```bash
cd frontend-react
npm install
cp .env.example .env   # ajuster VITE_API_URL si besoin
npm run dev
```

L'app tourne sur `http://localhost:5173` et appelle le backend Express sur
`http://localhost:4000/api` (modifiable dans `.env`).

## ⚠️ Point à vérifier avec toi : contrat du CAPTCHA

Le composant `src/components/Captcha.jsx` suppose que ton backend expose :

- `GET /api/auth/captcha` → `{ captchaId, question }`
- Le login/register accepte `{ captchaId, captchaAnswer, ... }` dans le body

Comme tu as ajouté le verrouillage/CAPTCHA de ton côté, **vérifie que les noms de champs
correspondent** (fichier `Captcha.jsx` + `AuthContext.jsx`). Si ton backend utilise d'autres
noms, envoie-moi juste `auth.routes.js` mis à jour et j'ajuste les 3 lignes concernées.

## Application mobile (PWA)

Comme demandé, plutôt qu'un vrai projet React Native/Flutter (qui nécessite un environnement
Android Studio / Xcode que je n'ai pas ici pour produire un vrai APK), l'app est configurée en
**PWA** — l'alternative explicitement acceptée par le cahier des charges (section 3.5) :

- `public/manifest.json` : nom, icônes, couleur de thème
- `public/sw.js` : service worker (cache des pages + fallback hors-ligne)
- Icônes générées dans `public/icons/` (à remplacer par ton vrai logo si tu veux)

### Pour l'installer sur un téléphone

1. Déployer le build (`npm run build`, servir le dossier `dist/` en HTTPS — obligatoire pour
   qu'un service worker fonctionne, sauf en localhost)
2. Ouvrir le site dans Chrome (Android) ou Safari (iOS)
3. Menu → "Ajouter à l'écran d'accueil" / "Installer l'application"
4. L'app s'ouvre en plein écran comme une app native, avec une icône dédiée

Si tu as vraiment besoin d'un **APK** pour la soutenance (le cahier mentionne "installable
sans erreur"), la voie la plus rapide à partir de ce même code est d'emballer cette PWA avec
**Bubblewrap** (Google, génère un APK TWA à partir d'une PWA) ou **Capacitor**. Dis-moi si tu
veux qu'on prépare cette étape — elle nécessite Android Studio/le SDK Android en local, que je
ne peux pas exécuter ici.

## Structure

```
src/
  lib/            # api.js (fetch), format.js
  context/        # AuthContext, ToastContext
  components/     # Header, Chatbot, Captcha, BookCard, RouteGuards
  pages/          # Catalog, BookDetail, Login, Register, MyLoans,
                  # Reservations, Recommendations, Admin
```
