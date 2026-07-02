# Évaluation sensorielle — Lauzes

Application web pour le protocole d'évaluation auditive des sons de lauzes.

---

## Démarrage rapide (en local)

### 1. Prérequis

- [Node.js 18+](https://nodejs.org/) (LTS recommandé)
- npm (inclus avec Node.js)

### 2. Installation

```bash
cd lauze-sensory
npm install
```

### 3. Configuration

Copiez le fichier d'exemple et remplissez vos valeurs :

```bash
cp .env.local.example .env.local
```

Ouvrez `.env.local` et définissez :

```
ADMIN_PASSWORD=votre-mot-de-passe-admin
ADMIN_SECRET=une-longue-chaine-aleatoire-difficile-a-deviner
```

### 4. Déposer les fichiers audio

Copiez vos fichiers `.wav` dans le dossier `public/sounds/` :

```
public/
  sounds/
    son_isole_lauze1_expe1-1_1.wav
    son_isole_lauze2_expe1-1_3.wav
    ...
```

**Convention de nommage attendue :**
`son_isole_lauze{N}_expe{X}-{Y}_{idx}.wav`

Les fichiers qui ne correspondent pas à ce format (ex. `- Copie`) sont ignorés
automatiquement avec un avertissement dans la console.

### 5. Lancer l'application

```bash
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000) dans votre navigateur.

Pour que des experts sur le même réseau Wi-Fi se connectent, communiquez-leur
l'adresse IP de votre machine (ex. `http://192.168.1.42:3000`).

---

## Zone administration

Accessible à `/admin`. Mot de passe = valeur de `ADMIN_PASSWORD` dans `.env.local`.

Fonctionnalités :
- Liste des sessions (participant, date, statut)
- Compteurs globaux
- Export CSV (UTF-8, compatible `pandas.read_csv()`)
- Suppression d'une session individuelle (bouton "Supprimer" par ligne)
- Réinitialisation complète des données (bouton "Réinitialiser tout", double confirmation)

---

## Déploiement — Pourquoi pas Vercel ?

**Vercel n'est pas compatible avec cette app.** Deux raisons :

1. `better-sqlite3` utilise des binaires natifs compilés pour une plateforme
   spécifique. Vercel exécute du code dans des fonctions serverless éphémères
   où ces binaires ne peuvent pas être chargés correctement.
2. Même si c'était possible, Vercel ne dispose pas d'un système de fichiers
   persistant : la base de données SQLite serait détruite à chaque redémarrage.

Utilisez **Railway** à la place.

---

## Déploiement sur Railway

Railway est une plateforme d'hébergement simple qui permet de déployer
l'application en ligne avec une URL publique persistante.

### Étape 1 — Créer un dépôt GitHub

```bash
git init
git add .
git commit -m "Initial commit"
```

Créez un dépôt sur [github.com](https://github.com) et poussez votre code :

```bash
git remote add origin https://github.com/votre-nom/lauze-sensory.git
git push -u origin main
```

> **Note sur les fichiers audio :** Les fichiers `.wav` dans `public/sounds/`
> doivent être inclus dans le dépôt git pour être disponibles en production.
> Si la taille totale dépasse 100 Mo, utilisez [Git LFS](https://git-lfs.github.com/) :
> ```bash
> git lfs install
> git lfs track "public/sounds/*.wav"
> git add .gitattributes
> ```

### Étape 2 — Créer le projet Railway

1. Allez sur [railway.app](https://railway.app) et créez un compte
2. Cliquez **New Project → Deploy from GitHub repo**
3. Sélectionnez votre dépôt `lauze-sensory`

### Étape 3 — Configurer le volume (base de données)

Pour que la base de données SQLite persiste entre les redémarrages :

1. Dans votre projet Railway, allez dans l'onglet **Settings → Volumes**
2. Ajoutez un volume monté sur `/app/data`

### Étape 4 — Variables d'environnement

Dans Railway, onglet **Variables**, ajoutez :

| Clé | Valeur |
|-----|--------|
| `ADMIN_PASSWORD` | votre-mot-de-passe-admin |
| `ADMIN_SECRET` | une-longue-chaine-aleatoire |
| `DATA_DIR` | `/app/data` |

### Étape 5 — Déployer

Railway déploie automatiquement à chaque `git push`. Votre URL sera visible
dans l'onglet **Settings → Domains**.

---

## Structure du projet

```
lauze-sensory/
├── app/
│   ├── page.tsx                    # Accueil (formulaire prénom)
│   ├── session/[id]/
│   │   ├── phase1/[idx]/page.tsx   # Écoute libre (son 0–4)
│   │   ├── phase2/[idx]/page.tsx   # Notation structurée
│   │   └── done/page.tsx           # Page de fin
│   ├── admin/
│   │   ├── page.tsx                # Dashboard admin
│   │   └── login/page.tsx          # Connexion admin
│   └── api/                        # Routes API
├── lib/
│   ├── db.ts                       # Base de données SQLite
│   ├── sounds.ts                   # Détection des fichiers audio
│   └── auth.ts                     # Authentification admin
├── public/
│   └── sounds/                     # ← Déposez vos fichiers .wav ici
└── data/
    └── lauze.db                    # Créé automatiquement au premier lancement
```

---

## Format CSV exporté

Colonnes (dans l'ordre) :

```
session_id, participant, started_at, completed_at,
sound_id, filename, lauze, experience,
play_count_phase1, play_count_phase2,
free_words, free_definitions,
mat_cristallin, creux_plein, grave_aigu, sourd_metallique, dense_leger, court_long,
mat_cristallin_touched, creux_plein_touched, grave_aigu_touched,
sourd_metallique_touched, dense_leger_touched, court_long_touched,
comment
```

Encodage UTF-8 avec BOM. Champs texte entourés de guillemets, retours à la ligne
remplacés par ` / `. Compatible avec `pandas.read_csv("export.csv")`.

---

## Dépannage

**Aucun son disponible au démarrage**
→ Vérifiez que des fichiers `.wav` sont présents dans `public/sounds/` et
  qu'ils respectent la convention `son_isole_lauze{N}_expe{X}-{Y}_{idx}.wav`.
  La console serveur affiche les fichiers ignorés.

**La base de données est réinitialisée à chaque redémarrage (Railway)**
→ Vérifiez que le volume est bien monté sur `/app/data` et que `DATA_DIR=/app/data`
  est défini dans les variables d'environnement.

**L'audio ne se charge pas**
→ Vérifiez que les fichiers sont dans `public/sounds/` (et non dans un sous-dossier).
  L'URL d'accès est `/sounds/nom-du-fichier.wav`.
