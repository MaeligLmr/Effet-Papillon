# Effet papillon — pièce interactive

Vue 3 + Vite + Supabase (Postgres/Realtime), déployé sur GitHub Pages.

| Page | URL | Rôle |
|---|---|---|
| Public | `/` | Téléphones : vote 20 s |
| Écran | `/#/screen` | Projection : QR, résultats en direct |
| Régie | `/#/admin` | Lance les sondages, enchaîne les scènes |

## Dev
```bash
npm install
cp .env.example .env     # puis renseigner l'URL et la clé publishable
npm run dev              # exposé sur le réseau local (téléphones sur le même Wi-Fi)
```
Ouvre l'écran et la régie via l'adresse réseau affichée par Vite (pas `localhost`), sinon le QR code pointera vers `localhost`.

**Mode démo (design sans Supabase)** : `?demo=voting|result|ready|scene|end` avant le `#`, par ex.
`http://localhost:5173/?demo=voting#/screen` ou `?demo=result&node=tess_v2#/`.

## 1. Supabase
1. SQL Editor → coller `supabase/setup.sql` → Run. La **clé admin est générée** et affichée dans le résultat (colonne `CLÉ ADMIN`). Pour la changer : `update config set admin_key = 'ta-cle';`
2. Project Settings → API : URL du projet + clé **publishable** → `.env`.
3. Sur `/#/admin`, saisis la clé dans la popup (mémorisée sur l'appareil).

## 2. Déploiement (GitHub Pages)
1. Pousser sur GitHub (branche `main`).
2. Settings → Pages → Source : **GitHub Actions**.
3. Settings → Secrets and variables → Actions → New repository secret :
   `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Chaque push sur `main` lance `.github/workflows/deploy.yml`.

La clé publishable est publique par conception (elle finit dans le JS du site) : la sécurité repose sur les droits et triggers de `supabase/setup.sql`. Ne jamais mettre la clé `secret` / `service_role` dans ce projet.

## Le jour J
- Un projet Supabase gratuit se met en pause après ~1 semaine d'inactivité : le réveiller la veille.
- Répétition avec quelques téléphones, puis « Tout remettre à zéro » (Secours, dans la régie).

## Structure
- `src/story.json` : tout le scénario (scènes, votes, fins)
- `src/lib/game.js` : état temps réel · `admin.js` : actions régie · `dialog.js` : popups internes
- `src/views/` : Vote, Screen, Admin · `src/components/` : Poster (affiche + couronne de points dessinée en canvas), Decor (fond, papillons et marques aléatoires), Modal
- `src/style.css` : direction artistique (palette, polices Boldonse + Courier New)
- `src/assets/papillons/white/` et `src/assets/halftone_marks/white/` : images tirées au sort à chaque ouverture (1 papillon + 1 marque, soit 2 assets par page) — ajouter/retirer un fichier suffit
- `src/assets/backgrounds/bg.png` : bande d'image en bas à droite · `public/favicon.ico` : favicon
