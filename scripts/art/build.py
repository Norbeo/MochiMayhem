#!/usr/bin/env python3
"""Fabrique tout public/art à partir des 35 planches Canva. Usage : build.py dossier_des_planches (V1.jpg à V35.jpg)."""
import os, shutil, sys, tempfile, cv2, numpy as np
from cut import cut
SRC, OUT = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'public/art'
V = lambda n: f'{SRC}/V{n}.jpg'
q = lambda names, pre: [pre + n for n in names.split()]

cut(V(1), f'{OUT}/hero', 384, q('mochi boba pudding matcha cocoa', ''))
cut(V(5), f'{OUT}/hero', 384, q('macaron dango sundae', ''))
cut(V(2), f'{OUT}/enemy', 150, q('gumdrop lemonlet pickleton brocco cupcake bat jelly jellyMini donut', ''))
cut(V(6), f'{OUT}/enemy', 150, q('chili ember walnut sauce ginger emberBat', ''))
cut(V(3), f'{OUT}/boss', 340, q('lemonKing broccoliTitan queenCupcake lemonKing_atk broccoliTitan_atk queenCupcake_atk', ''), rows_tol=.2, scale=.7)
cut(V(4), f'{OUT}/boss', 340, q('pickleBaron jellyKing gumdropGiant pickleBaron_atk jellyKing_atk gumdropGiant_atk', ''), rows_tol=.2, scale=.7)
cut(V(7), f'{OUT}/boss', 340, q('chiliDragon caramelGolem chiliDragon_atk caramelGolem_atk', ''), rows_tol=.2, scale=.7)
cut(V(8), f'{OUT}/icon', 144, q('wand orbit slash leaf bomb zap wand_evo orbit_evo slash_evo leaf_evo bomb_evo zap_evo', 'w_'))
cut(V(9), f'{OUT}/icon', 144, q('heart sneaker magnet power quick bubble regen wisdom clover', 'p_'))
cut(V(10), f'{OUT}/icon', 144, q('vitality strength swiftness haste magnet wisdom greed luck', 'u_'))
SHOTS = 'star star_evo pearl pearl_evo leaf leaf_evo bomb bomb_evo spit slash boom bolt'
cut(V(11), f'{OUT}/shot', 200, q(SHOTS, ''), flip=set(SHOTS.split()) - {'bomb', 'boom', 'slash'})
cut(V(12), f'{OUT}/item', 128, q('gem0 gem1 gem2 coin coins heart magnet chest chest_open', ''))
cut(V(13), f'{OUT}/icon', 128, q('home heroes boosts shop quests settings pause lock ad vip gift reroll', 'ui_'))
cut(V(14), f'{OUT}/deco', 220, [f'meadow{i}' for i in range(8)])
cut(V(15), f'{OUT}/deco', 220, [f'cave{i}' for i in range(8)])
cut(V(16), f'{OUT}/deco', 220, [f'frosty{i}' for i in range(8)])
cut(V(17), f'{OUT}/deco', 220, [f'volcano{i}' for i in range(8)])
cut(V(29), f'{OUT}/shop', 360, q('starter vip coins', ''))

# Planche 31 : arc de Macaron et brochette de Dango (4 icônes en haut, 4 effets en dessous)
NEW = q('w_bow w_bow_evo w_spear w_spear_evo arrow arrow_evo skewer skewer_evo', '')
with tempfile.TemporaryDirectory() as tmp:
    cut(V(31), tmp, 144, NEW, rows_tol=.2)
    for n in NEW[:4]: shutil.copy(f'{tmp}/{n}.webp', f'{OUT}/icon/{n}.webp')
    # fond gris enfermé entre les deux flèches de l'arc évolué
    b = cv2.imread(f'{tmp}/w_bow_evo.webp', -1); c = b[..., :3].astype(int)
    b[(np.ptp(c, 2) < 16) & (np.abs(c.mean(2) - 108) < 28), 3] = 0
    cv2.imwrite(f'{OUT}/icon/w_bow_evo.webp', b, [cv2.IMWRITE_WEBP_QUALITY, 90])
    cut(V(31), tmp, 260, NEW, rows_tol=.2)
    for n in NEW[4:]: shutil.copy(f'{tmp}/{n}.webp', f'{OUT}/shot/{n}.webp')

# Planche 32 : compagnons (bébés des boss). Planches 33 à 35, si présentes : tenues des héros
cut(V(32), f'{OUT}/pet', 200, q('lemonKing broccoliTitan queenCupcake pickleBaron jellyKing gumdropGiant chiliDragon caramelGolem', ''))
for n, names in ((33, 'mochi boba pudding matcha'), (34, 'macaron cocoa dango sundae'), (35, 'cocoa dango')): # la 35 remplace deux héros ratés de la 34
    if os.path.exists(V(n)): cut(V(n), f'{OUT}/hero', 384, [f'{h}_skin' for h in names.split()], glows=n != 34)


def seamless(im, m=.12):
    """Rend une texture raccordable : fondu des bords avec le bord opposé."""
    im = im.astype(np.float32)
    for ax in (0, 1):
        n = im.shape[ax]; b = int(n * m)
        a = np.moveaxis(im, ax, 0)
        w = np.linspace(0, 1, b).reshape(-1, 1, 1)
        core = a[: n - b].copy()
        core[:b] = a[:b] * w + a[n - b:] * (1 - w)
        im = np.moveaxis(core, 0, ax)
    return im


for n, name in ((18, 'meadow'), (19, 'cave'), (20, 'frosty'), (21, 'volcano')):
    t = cv2.resize(seamless(cv2.imread(V(n))), (768, 768), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{OUT}/ground_{name}.webp', t.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84])
for n, name in ((22, 'meadow'), (23, 'cave'), (24, 'frosty'), (25, 'volcano')):
    cv2.imwrite(f'{OUT}/stage_{name}.webp', cv2.resize(cv2.imread(V(n)), (800, 450), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 84])
for n, name in ((26, 'menu'), (27, 'loading')):
    cv2.imwrite(f'{OUT}/{name}.webp', cv2.imread(V(n)), [cv2.IMWRITE_WEBP_QUALITY, 84])

# Icône : favicon, Android (adaptative : l'illustration tient dans le cercle visible, bords prolongés) et Play Store
ico = cv2.imread(V(28))
cv2.imwrite(f'{OUT}/icon.webp', cv2.resize(ico, (192, 192), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 88])
cv2.imwrite(f'{OUT}/icon-512.png', cv2.resize(ico, (512, 512), interpolation=cv2.INTER_AREA))
os.makedirs('store', exist_ok=True)
cv2.imwrite('store/icon-512.png', cv2.resize(ico, (512, 512), interpolation=cv2.INTER_AREA))
ban = cv2.imread(V(30)); h, w = ban.shape[:2]; nh = round(w * 500 / 1024); y = (h - nh) // 2
cv2.imwrite('store/feature-1024x500.png', cv2.resize(ban[y:y + nh], (1024, 500), interpolation=cv2.INTER_AREA))
RES = 'android/app/src/main/res'
for d, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    full, inner = round(108 * k), round(69 * k)
    a = cv2.resize(ico, (inner, inner), interpolation=cv2.INTER_AREA); b = (full - inner) // 2
    cv2.imwrite(f'{RES}/mipmap-{d}/ic_launcher_foreground.png', cv2.copyMakeBorder(a, b, full - inner - b, b, full - inner - b, cv2.BORDER_REPLICATE))
    n = round(48 * k)
    sq = cv2.cvtColor(cv2.resize(ico, (n, n), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2BGRA)
    for name, r in (('ic_launcher', .22), ('ic_launcher_round', .5)):
        yy, xx = np.mgrid[:n, :n] + .5; c = n * r
        dx = np.maximum(np.abs(xx - n / 2) - (n / 2 - c), 0); dy = np.maximum(np.abs(yy - n / 2) - (n / 2 - c), 0)
        o = sq.copy(); o[..., 3] = (np.clip(c - np.hypot(dx, dy) + .5, 0, 1) * 255).astype(np.uint8)
        cv2.imwrite(f'{RES}/mipmap-{d}/{name}.png', o)
# Écran de démarrage Android : l'illustration de chargement, recadrée
load = cv2.imread(V(27)); lh, lw = load.shape[:2]
import glob
for f in glob.glob(f'{RES}/drawable*/splash.png'):
    th, tw = cv2.imread(f).shape[:2]
    k = max(tw / lw, th / lh); r = cv2.resize(load, (round(lw * k), round(lh * k)), interpolation=cv2.INTER_AREA)
    y = round((r.shape[0] - th) * .55); x = (r.shape[1] - tw) // 2
    cv2.imwrite(f, r[y:y + th, x:x + tw])
