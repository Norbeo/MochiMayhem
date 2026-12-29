#!/usr/bin/env python3
"""Découpe des planches Canva (fond gris uni) en sprites détourés.
Aucun sprite n'est coupé : chaque sujet garde tous ses morceaux (étincelles comprises), rattachés au plus proche.
cut(planche, dossier, taille_max, noms, flip=()) : noms dans l'ordre des lignes de haut en bas, puis de gauche à droite.
scale : échelle commune à toute la planche (les deux poses d'un boss gardent ainsi la même taille)."""
import os, cv2, numpy as np


def cut(src, out, size, names, flip=(), rows_tol=.13, scale=None, glows=True):
    im = cv2.imread(src); h, w = im.shape[:2]
    edge = np.concatenate([im[:12].reshape(-1, 3), im[-12:].reshape(-1, 3), im[:, :12].reshape(-1, 3), im[:, -12:].reshape(-1, 3)])
    bg = np.median(edge, 0)
    d = np.abs(im.astype(np.float32) - bg).max(2)
    # fond = pixels proches du gris ET reliés au bord, ou grandes poches fermées de gris
    near = (d < 26).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(near, connectivity=4)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    flat = np.zeros(n, bool)
    mean = np.bincount(lab.ravel(), d.ravel(), n) / np.maximum(1, st[:, 4])
    for i in range(1, n):
        flat[i] = i in border or (st[i, 4] > 250 and mean[i] < 9)
    fg = (~flat[lab]).astype(np.uint8); fg[lab == 0] = 1
    # lueurs : pixels teintés de gris reliés au fond et jamais plus sombres que lui (les contours, sombres, bloquent)
    bgmask = flat[lab] & (lab > 0)
    lum = im.astype(np.float32).mean(2)
    soft = ((d < 105) & (lum > bg.mean() - 12)) | bgmask
    n2, lab2 = cv2.connectedComponents(soft.astype(np.uint8), connectivity=4)
    glow = np.isin(lab2, np.unique(lab2[bgmask])) & soft & ~bgmask
    if not glows: glow[:] = False # planche sans lueur : les teintes pâles restent pleines
    galpha = np.where(glow, np.clip((d - 8) / 110, 0, 1), 1).astype(np.float32)
    # regroupement en sujets
    blob = cv2.dilate(fg, np.ones((9, 9), np.uint8))
    n, lab, st, ce = cv2.connectedComponentsWithStats(blob)
    big = sorted(range(1, n), key=lambda i: -st[i, 4])[:len(names)]
    owner = np.zeros(n, int)
    for i in range(1, n):
        if i in big: owner[i] = i; continue
        gap = lambda b: max(0, st[b,0]-st[i,0]-st[i,2], st[i,0]-st[b,0]-st[b,2]) + max(0, st[b,1]-st[i,1]-st[i,3], st[i,1]-st[b,1]-st[b,3])
        b = min(big, key=gap)
        if st[i, 4] > 200 and gap(b) < 90: owner[i] = b
    rows = []
    for i in sorted(big, key=lambda i: ce[i][1]):
        if rows and abs(ce[i][1] - ce[rows[-1][0]][1]) < h * rows_tol: rows[-1].append(i)
        else: rows.append([i])
    order = [i for r in rows for i in sorted(r, key=lambda i: ce[i][0])]
    os.makedirs(out, exist_ok=True)
    for name, i in zip(names, order):
        m = ((owner[lab] == i) & (fg > 0)).astype(np.uint8)
        x, y, bw, bh = cv2.boundingRect(m); p = 6
        assert x > 0 and y > 0 and x + bw < w and y + bh < h, f'{name} touche le bord'
        s = np.s_[max(0, y-p):y+bh+p, max(0, x-p):x+bw+p]
        # bord adouci : léger retrait puis retrait du gris mélangé dans la couleur
        a = cv2.GaussianBlur(cv2.erode(m[s], np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.1)
        a = a * galpha[s]
        c = im[s].astype(np.float32)
        aa = np.clip(a, .2, 1)[..., None]
        c = np.clip((c - bg * (1 - aa)) / aa, 0, 255)
        pm = np.dstack([c * a[..., None], a * 255])
        k = scale or min(1, size / max(pm.shape[:2]))
        pm = cv2.resize(pm, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        al = pm[..., 3:] / 255
        res = np.dstack([pm[..., :3] / np.maximum(al, 1e-3), pm[..., 3]]).clip(0, 255).astype(np.uint8)
        if name in flip: res = res[:, ::-1]
        cv2.imwrite(f'{out}/{name}.webp', res, [cv2.IMWRITE_WEBP_QUALITY, 90])
