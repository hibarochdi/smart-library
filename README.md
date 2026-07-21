# Smart Library — Monorepo

```
smart-library/
├── backend/           # API Node.js/Express + MySQL
├── frontend-react/    # Interface React (Vite) + PWA
├── .github/workflows/ # CI/CD GitHub Actions
└── .gitignore
```

## 1. Créer le repo GitHub

1. Va sur https://github.com/new
2. Nom du repo : `smart-library` (ou ce que tu veux)
3. **Ne coche PAS** "Add a README file" (on a déjà tout en local)
4. Clique "Create repository"
5. GitHub t'affiche une URL du type `https://github.com/TON-PSEUDO/smart-library.git` — garde-la

## 2. Organiser tes dossiers en local

Mets `backend/`, `frontend-react/`, `.gitignore` et ce `.github/` **au même niveau**, dans un seul dossier `smart-library/` :

```
smart-library/
├── backend/
├── frontend-react/
├── .github/
└── .gitignore
```

## 3. Initialiser Git et pousser (PowerShell)

```powershell
cd chemin\vers\smart-library
git init
git add .
git commit -m "Premier commit : backend + frontend React + CI"
git branch -M main
git remote add origin https://github.com/TON-PSEUDO/smart-library.git
git push -u origin main
```

Si Git te demande de te connecter, suis les instructions à l'écran (authentification GitHub via navigateur).

## 4. Vérifier que la CI tourne

1. Va sur ton repo GitHub → onglet **Actions**
2. Tu dois voir "Backend CI" et "Frontend CI" se lancer automatiquement après le push
3. Une coche verte ✅ = tout compile correctement. Une croix rouge ❌ = clique dessus pour voir l'erreur

## 5. Travailler avec des branches (recommandé pour le cahier des charges)

Le cahier des charges demande un historique de commits structuré (main/dev/feature). Exemple de flux :

```powershell
git checkout -b dev
# ... tu travailles, tu commits ...
git push -u origin dev

git checkout -b feature/recommandations
# ... tu travailles ...
git add .
git commit -m "feat: améliore l'algorithme de recommandations"
git push -u origin feature/recommandations
# puis tu ouvres une Pull Request sur GitHub vers dev
```

## Ce que vérifient les workflows

- **Backend CI** : installe les dépendances, vérifie que tous les fichiers `.js` n'ont pas d'erreur de syntaxe
- **Frontend CI** : installe les dépendances et lance `npm run build` (si ça échoue, ça veut dire qu'il y a une erreur qui casserait le site en production)

Ils se déclenchent uniquement quand tu modifies `backend/` ou `frontend-react/` respectivement, sur un push ou une pull request vers `main`/`dev`.
