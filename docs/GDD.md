# Mochi Mayhem — GDD simplifié

**Genre** : survivor-like mobile (portrait), parties de 4 à 6 minutes.
**Plateformes** : Android d'abord, iOS ensuite. HTML5 Canvas + Vite + Capacitor.
**Style** : chibi kawaii, pastel, contours épais violet foncé, grosses têtes, joues roses.

## Pitch
Le royaume de **Sugarvale** (peuple de desserts vivants) est envahi par les **Sourlings** : citrons, brocolis,
cornichons et autres bonbons aigres tout en colère. Un petit héros chibi doit les repousser à coups de baguettes
étincelantes, de perles de bubble tea et de bombes au cacao.

## Boucle de jeu (une partie)
1. Le joueur déplace son héros avec un joystick virtuel flottant (ou ZQSD/flèches au clavier).
2. Les armes tirent automatiquement. Les ennemis lâchent des gemmes d'XP (+ pièces, cœurs, aimants).
3. Chaque niveau : **1 amélioration parmi 3** (nouvelle arme, niveau d'arme, passif). Relance des choix possible (pub récompensée, gratuite en VIP).
4. Vagues d'ennemis de plus en plus denses, swarms, élites, **3 boss** (≈1:45, 3:15, 4:45). Tuer le dernier boss = victoire.
5. Fin de partie : pièces gagnées (doublables via pub récompensée), progression méta, missions, succès.

Durée cible : victoire en 4:45 à 5:30 ; défaite en général entre 2:30 et 5:00.

## Héros (8)
| Héros | Arme de départ | Trait | Déblocage |
|---|---|---|---|
| Mochi (lapin-riz) | Sparkle Wand | +10 % XP | Gratuit |
| Boba (chat bubble tea) | Pearl Orbit niv. 3 | +12 % vitesse | 400 |
| Pudding (chiot chevalier) | Sugar Slash niv. 3 | +25 % PV | 1 000 |
| Matcha (grenouille) | Leaf Boomerang niv. 2 | +15 % zone | 1 900 |
| Macaron (oiseau archer) | Berry Bow niv. 2 | +15 % critique | 3 000 |
| Cocoa (ours) | Cocoa Bomb niv. 2 | +15 % dégâts | 4 200 |
| Dango (hamster) | Dango Spear niv. 3 | -12 % recharge | 5 000 |
| Sundae (pingouin) | Zap Sprinkles niv. 2 | +1,2 PV/s | 6 500 |

## Armes (8, niveaux 1 à 6)
Sparkle Wand (projectiles guidés), Pearl Orbit (perles en orbite), Sugar Slash (arc de mêlée),
Leaf Boomerang (aller-retour perforant), Cocoa Bomb (explosion de zone), Zap Sprinkles (foudre en chaîne),
Berry Bow (flèches droites qui traversent tout), Dango Spear (rafale d'estocs).
4 emplacements d'armes. Chaque arme appartient à un seul héros : débloquer le héros la rend disponible dans toutes les parties. Une arme trouvée tard arrive déjà au niveau 2 ou 3. Les évolutions apparaissent à partir de 1:45.

## Passifs (9, niveaux 1 à 5), 4 emplacements
Heart Candy (PV), Sneaker (vitesse), Magnet Pop (aimant), Power Pop (dégâts), Quick Tick (recharge),
Big Bubble (zone), Mint Regen (régénération), Wisdom Cookie (XP), Lucky Clover (critique).

## Ennemis (15) et boss (8)
Gumdrop (base), Lemonlet (rapide, zigzag), Pickleton (tank lent), Brocco (costaud), Cupcake Spitter (tireur),
Sour Bat (volant erratique), Jelly Splitter (se divise), Donut Roller (charge).
Boss : Lemon King, Broccoli Titan, Queen Cupcake, Pickle Baron, Jelly King, Gumdrop Giant, Chili Dragon, Caramel Golem — chacun avec 2 ou 3 patterns et une pose d'attaque.
Monde 4 : Chili Hothead, Emberling, Walnut Bandit, Hot Sauce (tireur), Ginger Brute (charge), Ember Bat.

## Niveaux (4)
1. **Candy Meadow** (gratuit) — 2. **Choco Cave** (après victoire niveau 1) — 3. **Frosty Fizz** (après victoire niveau 2) — 4. **Caramel Volcano** (après victoire niveau 3).
Chaque niveau se joue en **Normal, Difficile, Extrême** : gagner une difficulté donne une gemme, une prime unique et ouvre la suivante (12 gemmes à collectionner).
Chaque niveau : décor, pool d'ennemis, boss et multiplicateurs propres.

## Méta-progression
- **Pièces** (monnaie douce) : gagnées en fin de partie, missions, succès, pubs bonus.
- **Améliorations permanentes** (niveau 10 max) : Vitality, Strength, Swiftness, Haste, Magnet, Wisdom, Greed, Luck.
- **Déblocages** : héros, chacun avec son arme exclusive.
- **Missions quotidiennes** : 3 par jour (graine = date) + **série de connexion** sur 7 jours.
- **Succès** : 32, avec récompense en pièces.

## Monétisation (sans promesse de revenus)
- **Pub récompensée** : ressusciter (1×/partie), doubler les gains, relancer les choix (max 2/partie), bonus de pièces boutique (3×/jour).
- **Pub interstitielle** : seulement au retour au menu, jamais avant la 4e partie, au plus 1 toutes les 3 parties et espacées de 4 min.
- **Achats intégrés** (RevenueCat) : **Starter Pack** (pièces + héros Pudding et son arme, achat unique), **VIP Pass** (entitlement `vip` : plus aucune pub obligatoire, gains ×2 automatiques, 1 résurrection gratuite par partie, relances gratuites, badge).
- **Consentement** : UMP (RGPD) au premier lancement + bouton « Options de confidentialité » dans les réglages.
- Les pubs récompensées restent facultatives pour tous les joueurs.

## Technique
- Moteur de jeu pur JS sans DOM (`src/game`) → rendu Canvas séparé (`src/render`) → simulation headless Node pour l'équilibrage.
- UI en DOM/CSS (menus, HUD), services (`ads`, `iap`, `consent`) avec implémentations web simulées pour tester dans le navigateur.
- Sauvegarde locale versionnée (localStorage), i18n FR/EN.
- Art : 35 planches Canva découpées en 171 images par `scripts/art/build.py` (liste : `docs/CANVA_QUEUE.md`). Aucun dessin en code pour les personnages, décors, armes ou icônes ; les animations sont faites en code à partir d'une seule image.

## Rejouabilité (0.6)
- **Mode sans fin** : ouvert quand un monde est gagné. Après 5 min, vagues toutes les 35 s (nuée, élites, boss au hasard) et ennemis de plus en plus forts. Record par monde.
- **Niveaux de héros** (1 à 10) : +2 % dégâts et PV par niveau. Niv. 5 : bonus partagé avec tous les héros. Niv. 10 : talent doublé. Données : `src/meta/heroLevels.js`.
- **Défi du jour** : héros, monde et règle imposés (7 règles, `src/data/daily.js`), améliorations prêtées, 500 pièces une fois par jour.
- **Boss** : entrée en scène (combat figé, caméra, bandes de cinéma) et une attaque signature chacun (`src/game/enemyAI.js`).
- **Coffres** : ouverture animée ; coffre chanceux = les 3 améliorations (22 %, 50 % sur un boss).
- **Musiques** : `src/core/music.js`, 6 morceaux (menu, 4 mondes, boss).
- **Outils** : `node scripts/journey.mjs` simule un parcours complet (46 à 87 parties pour tout gagner avec le robot).
- **Confort (0.7)** : noms français, dégâts par arme (pause et fin de partie), options secousses et chiffres, qualité d'image adaptative, conseils de première partie, entrée de boss abrégée après la première rencontre.

## Collection et Frénésie (0.8)
- **Frénésie** : une jauge se remplit en battant des ennemis (1 / élite 12 / boss 35, sur 140 puis +110 à chaque usage). Pleine, un bouton lance 5,5 s d'invincibilité : vitesse x1,3, dégâts x1,3, recharge x0,8, ennemis renversés au contact, gemmes attirées. Espace au clavier.
- **Compagnons** : battre un boss 3 fois (toutes parties confondues) fait venir son bébé. Il ramasse gemmes et pièces proches et donne un petit bonus. Un seul actif.
- **Tenues** : une par héros (les 8 sont dessinées), héros niveau 3 puis 1 500 pièces. Purement visuel, aucun achat réel.
- **Traînées** : 6, gagnées par des exploits. Purement visuel.
- **Album** : 22 créatures, 3 paliers chacune (50 / 500 / 3000 ennemis, 1 / 5 / 20 boss) qui donnent des pièces.
- **Fluidité** : images préparées à la taille réelle de l'écran, éclair blanc précalculé, temps d'image lissé, seul l'onglet visible est construit.
- **Équilibrage** : Difficile et Extrême durcis pour compenser. Robot : 49 à 94 parties pour finir les 4 mondes.
- Données : `src/data/cosmetics.js`. Règles : `src/meta/collection.js`.
