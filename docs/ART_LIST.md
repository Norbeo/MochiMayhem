# Mochi Mayhem — liste des visuels et prompts Canva

Règle : **une image à la fois, uniquement après « Go »**. Pas de nouvelle tentative d'une approche qui a déjà échoué.
Les sprites de jeu (héros, ennemis, projectiles) sont dessinés en code, donc cohérents et gratuits.
Canva sert aux illustrations « premium » : icône, écran titre, portraits, boss, cartes de niveaux, visuel Play Store.
Chaque fichier est déposé dans `public/art/` avec le nom indiqué ; le jeu l'utilise s'il existe, sinon il garde le dessin procédural.

## Verrou de style (ajouté à chaque prompt)
`cute chibi kawaii mobile game illustration, big head and tiny body, thick soft dark-purple outline (#4a2c5a), flat pastel colors with gentle cel shading, glossy highlights, rosy blush cheeks, big sparkly eyes, sugar and dessert fantasy theme, soft pastel palette of pink, mint, lemon and lavender, clean consistent style, no text, no letters, no watermark`

## Priorité 1 — indispensables
| # | Fichier | Format | Prompt (avant le verrou de style) |
|---|---|---|---|
| V01 | `icon.png` | 1:1, 1024 | Mochi, a round white rice-cake bunny hero with tall upright pink-lined ears, rosy cheeks and a pink scarf, holding a tiny star wand, big happy face centered, sparkles and pink-lavender gradient background, app icon composition, fills the frame |
| V02 | `title.png` | 9:16 | Title screen key art: five chibi dessert heroes standing together in the lower half (white bunny with pink scarf, cream cat with a boba-cup body and a pink straw on its head, golden puppy with a caramel pudding hat topped by a cherry and blue overalls, green frog with a leaf on its head, brown chocolate-chip bear with a pink bow tie) on a candy meadow with lollipop trees and a pastel castle, large empty sky area in the top third for a logo |
| V03 | `hero_mochi.png` | 1:1 | Mochi, white rice-cake bunny with tall upright pink-lined ears and a pink scarf, holding a sparkle star wand, cheerful pose, centered, plain pastel pink background |
| V04 | `hero_boba.png` | 1:1 | Boba, a cream-colored cat whose body is a bubble-tea cup with dark tapioca pearls, pink straw on its head, whiskers, pearls floating around, cheeky pose, centered, plain pastel lavender background |
| V05 | `hero_pudding.png` | 1:1 | Pudding, a golden puppy with floppy brown ears, a caramel pudding hat topped with a pink cherry and blue overalls, holding a candy-cane sword, brave pose, centered, plain pastel yellow background |
| V06 | `hero_matcha.png` | 1:1 | Matcha, a calm light-green frog with big round eyes and a single tea leaf on its head, holding a leaf boomerang, centered, plain pastel mint background |
| V07 | `hero_cocoa.png` | 1:1 | Cocoa, a cuddly brown bear with chocolate-chip spots on its forehead and a pink bow tie, holding a round cocoa bomb with a lit fuse, centered, plain pastel peach background |

## Priorité 2 — boss
| # | Fichier | Format | Prompt |
|---|---|---|---|
| V08 | `boss_lemonKing.png` | 1:1 | Lemon King, a giant grumpy lemon with a golden crown, small angry eyebrows, leaf cape, menacing but cute, plain background |
| V09 | `boss_broccoliTitan.png` | 1:1 | Broccoli Titan, a huge stompy broccoli giant with a chunky body, frowning cutely, plain background |
| V10 | `boss_queenCupcake.png` | 1:1 | Queen Cupcake, a sour pink-purple cupcake queen with a tall swirl of frosting crown and sprinkles, scowling, plain background |
| V11 | `boss_pickleBaron.png` | 1:1 | Pickle Baron, a tall green pickle in a tiny top hat and monocle, grumpy, plain background |
| V12 | `boss_jellyKing.png` | 1:1 | Jelly King, a giant wobbly blue jelly cube with a tiny crown, angry eyes, translucent shine, plain background |
| V13 | `boss_gumdropGiant.png` | 1:1 | Gumdrop Giant, an enormous red gumdrop with sugar crystals and angry eyebrows, plain background |

## Priorité 3 — habillage
| # | Fichier | Format | Prompt |
|---|---|---|---|
| V14 | `stage_meadow.png` | 16:9 | Candy Meadow landscape: pastel green hills, lollipop flowers, cotton-candy clouds, no characters |
| V15 | `stage_cave.png` | 16:9 | Choco Cave landscape: warm brown chocolate cave with caramel stalactites and glowing sugar crystals, no characters |
| V16 | `stage_frosty.png` | 16:9 | Frosty Fizz landscape: icy blue meringue snowfields, peppermint trees, soda bubbles floating, no characters |
| V17 | `feature_graphic.png` | 1024×500 | Google Play feature graphic: the five chibi dessert heroes charging forward fighting a swarm of cute angry lemons and broccoli, wide composition, empty space on the left for a logo |

## Vérification
Prompts alignés sur l'apparence des personnages en jeu. Emplacements testés avec des images factices : `ART=1 node tests/tour.mjs`.

## Intégration
- `icon.png` → `@capacitor/assets` (icône + splash), `title.png` → écran d'accueil, `hero_*` → cartes héros, `boss_*` → bannière d'arrivée de boss, `stage_*` → cartes de niveaux.
- Si un fichier manque, le jeu dessine un équivalent procédural (déjà fonctionnel).
