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

## Héros (5)
| Héros | Arme de départ | Trait | Déblocage |
|---|---|---|---|
| Mochi (lapin-riz) | Sparkle Wand | +10 % XP | Gratuit |
| Boba (chat bubble tea) | Pearl Orbit | +12 % vitesse | 800 |
| Pudding (chiot chevalier) | Sugar Slash | +25 % PV | 2 200 |
| Matcha (grenouille) | Leaf Boomerang | +15 % zone | 4 500 |
| Cocoa (ours) | Cocoa Bomb | +15 % dégâts | 8 000 |

## Armes (6, niveaux 1 à 6)
Sparkle Wand (projectiles guidés), Pearl Orbit (perles en orbite), Sugar Slash (arc de mêlée),
Leaf Boomerang (aller-retour perforant), Cocoa Bomb (explosion de zone), Zap Sprinkles (foudre en chaîne).
4 emplacements d'armes. Les 3 premières sont gratuites, les autres s'achètent (ou viennent avec un héros).

## Passifs (9, niveaux 1 à 5), 4 emplacements
Heart Candy (PV), Sneaker (vitesse), Magnet Pop (aimant), Power Pop (dégâts), Quick Tick (recharge),
Big Bubble (zone), Mint Regen (régénération), Wisdom Cookie (XP), Lucky Clover (critique).

## Ennemis (8) et boss (6)
Gumdrop (base), Lemonlet (rapide, zigzag), Pickleton (tank lent), Brocco (costaud), Cupcake Spitter (tireur),
Sour Bat (volant erratique), Jelly Splitter (se divise), Donut Roller (charge).
Boss : Lemon King, Broccoli Titan, Queen Cupcake, Pickle Baron, Jelly King, Gumdrop Giant — chacun avec 2 patterns.

## Niveaux (3)
1. **Candy Meadow** (gratuit) — 2. **Choco Cave** (après victoire niveau 1) — 3. **Frosty Fizz** (après victoire niveau 2).
Chaque niveau : palette, pool d'ennemis, boss et multiplicateurs propres.

## Méta-progression
- **Pièces** (monnaie douce) : gagnées en fin de partie, missions, succès, pubs bonus.
- **Améliorations permanentes** (niveau 10 max) : Vitality, Strength, Swiftness, Haste, Magnet, Wisdom, Greed, Luck.
- **Déblocages** : héros, armes (Armory).
- **Missions quotidiennes** : 3 par jour (graine = date) + **série de connexion** sur 7 jours.
- **Succès** : 18, avec récompense en pièces.

## Monétisation (sans promesse de revenus)
- **Pub récompensée** : ressusciter (1×/partie), doubler les gains, relancer les choix (max 2/partie), bonus de pièces boutique (3×/jour).
- **Pub interstitielle** : seulement au retour au menu, jamais avant la 4e partie, au plus 1 toutes les 3 parties et espacées de 4 min.
- **Achats intégrés** (RevenueCat) : **Starter Pack** (pièces + héros Pudding + arme Leaf Boomerang, achat unique), **VIP Pass** (entitlement `vip` : plus aucune pub obligatoire, gains ×2 automatiques, 1 résurrection gratuite par partie, relances gratuites, badge).
- **Consentement** : UMP (RGPD) au premier lancement + bouton « Options de confidentialité » dans les réglages.
- Les pubs récompensées restent facultatives pour tous les joueurs.

## Technique
- Moteur de jeu pur JS sans DOM (`src/game`) → rendu Canvas séparé (`src/render`) → simulation headless Node pour l'équilibrage.
- UI en DOM/CSS (menus, HUD), services (`ads`, `iap`, `consent`) avec implémentations web simulées pour tester dans le navigateur.
- Sauvegarde locale versionnée (localStorage), i18n FR/EN.
- Art : sprites chibi procéduraux (cohérents, zéro asset) + illustrations Canva optionnelles (`public/art/*.png`) chargées si présentes (voir `docs/ART_LIST.md`).
