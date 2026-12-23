# Mochi Mayhem

Survivor-like mobile en style chibi kawaii. Le royaume de Sugarvale est envahi par les Sourlings : un petit héros se déplace au joystick, attaque automatiquement, ramasse des gemmes et choisit 1 amélioration parmi 3. Parties de ~5 min, 3 boss, méta-progression, missions quotidiennes, succès.

HTML5 Canvas + Vite + Capacitor (AdMob + UMP, RevenueCat). Pas de framework : JS ES modules.

## Démarrer
```bash
npm install
npm run dev          # http://127.0.0.1:5173  (clavier : flèches/WASD ; ?test=1 = pubs/achats auto-validés)
npm test             # test bout en bout Playwright (serveur dev requis)
npm run sim -- --runs 50 --stage meadow --hero mochi --meta 3   # simulation d'équilibrage
scripts/balance.sh 40 # tableau complet : tous les héros et mondes
node tests/tour.mjs   # captures de tous les écrans dans test-output/
npm run build
```
Prérequis : Node 22+ pour le web ; **Node 24+ pour la CLI Capacitor 9** (`npx cap ...`).

## Architecture
| Dossier | Rôle |
|---|---|
| `src/data` | Données d'équilibrage : héros, armes, passifs, ennemis, stages, méta |
| `src/game` | Moteur pur (sans DOM) : boucle, spawner, armes, IA, bot de test |
| `src/render` | Canvas : sprites illustrés, animation, caméra, effets |
| `src/ui` | Écrans DOM/CSS (accueil, héros, boutique, HUD, overlays) |
| `src/meta` | Progression permanente, missions, succès |
| `src/services` | Pubs (AdMob), achats (RevenueCat), consentement (UMP), avec mocks web |
| `src/core` | Stockage, entrées, audio WebAudio, i18n FR/EN |
| `scripts/sim.mjs` | Simulateur d'équilibrage headless |

## Illustrations
Toutes les images viennent de 31 planches Canva (liste et prompts : `docs/CANVA_QUEUE.md`). Pour les refaire : `python3 scripts/art/build.py <dossier avec V1.jpg à V31.jpg>` découpe tout dans `public/art/`, génère les icônes et l'écran de démarrage Android, et les visuels Play Store dans `store/`.

## Pubs et achats : passer en production
1. **AdMob** : créer l'app, les blocs *rewarded* et *interstitial*. Le jeu utilise par défaut les IDs de test Google.
2. **RevenueCat** : créer les produits `starter_pack` (non consommable) et `vip_pass` (non consommable, ou abonnement), entitlements `starter` et `vip`, puis récupérer la clé SDK Android.
3. **Secrets GitHub** (Settings → Secrets → Actions) : `ADMOB_APP_ID`, `ADMOB_REWARDED_ANDROID`, `ADMOB_INTERSTITIAL_ANDROID`, `REVENUECAT_ANDROID_KEY`. Sans eux, le build utilise les IDs de test et les achats sont désactivés en natif.
4. **UMP** : configurer le message de consentement dans AdMob (Confidentialité et messagerie). Renseigner l'adresse de contact dans `public/privacy.html` et publier l'URL (GitHub Pages) dans la fiche Play Store.
5. Release signée : ajouter un keystore (non fourni) ; le workflow actuel produit un APK *debug*.

## CI
- `pages.yml` : build + déploiement GitHub Pages (activer Pages → Source : GitHub Actions).
- `android.yml` : simulation d'équilibrage, build web, `cap sync`, `assembleDebug`, APK en artefact.

## Notes
- Aucune promesse de revenus. Les chiffres d'équilibrage viennent d'un bot simpliste : à affiner avec de vrais joueurs.
- Aspects légaux (statut micro-entrepreneur, TVA, RGPD, mentions) : à valider vous-même ; ce dépôt ne constitue pas un conseil juridique.
- iOS : `npx cap add ios` sur un Mac (Xcode), ajouter l'ID AdMob dans `Info.plist` (`GADApplicationIdentifier`) et la clé RevenueCat iOS.
