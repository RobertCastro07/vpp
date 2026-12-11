#!/usr/bin/env python3
"""Visual Point Panamá — vale-general-foto.py

Arma la foto de la pieza "Tu Vale General no es solo para el súper." a partir
de la escena generada con IA (con una tarjeta verde de croma en la billetera):

  1. la tarjeta REAL de Vale General, completa (pedido del usuario), apoyada
     sobre la billetera como recién sacada: tapa el verde de croma (lo que
     asome de él se rellena con cuero), lleva sombra sobre el cuero hacia abajo
     a la derecha (la luz viene de arriba a la izquierda) y un giro leve. No se
     agranda (escala <= 1) ni se retoca su contenido: solo recibe la luz de la
     escena (factor de 0,89 a 0,77 en diagonal, igual en los tres canales), un
     filo de luz de 1 px en los bordes que miran a la luz y una oclusión
     pegada a los de abajo y la derecha, para que tenga cuerpo. Es la versión
     oficial sin datos (sin número ni nombre), tal como la publica Vale
     General: estrella, "Vale General", chip, VISA y las ondas;
  2. retoques: quita la tapa del marcador y lo pasa a negro mate con los
     detalles en el amarillo del arco del logo (#F4E01F): la punta, un anillo
     junto a la punta y la banda del extremo; levanta las sombras de la
     billetera (grano del cuero + filo de luz cálida), sin tocar la tarjeta;
  3. el círculo de marcador alrededor de "lentes nuevos" pasa al mismo amarillo:
     se separa la tinta del papel por su color (la letra azul y los renglones no
     entran) y solo se cambia esa tinta, con su textura. El tramo de arriba cae
     en la sombra del aro y casi no tiene color: se sigue su trazo columna por
     columna y se repasa en amarillo, para que el círculo se vea cerrado;
  4. el truco del lente: la lista se ve borrosa (como sin lentes) y nítida solo a
     través de los cristales, con un reflejo suave en el vidrio.

uso: python3 herramientas/vale-general-foto.py post|historia SALIDA.png
Necesita opencv y numpy (pip install opencv-python-headless numpy).
Imprime un JSON con las medidas de la tarjeta; se niega a seguir si la tarjeta
quedaría agrandada o si no alcanza a tapar el verde de la escena.
"""
import json
import os
import sys

import cv2
import numpy as np

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vale-general')

# Luz de la escena sobre la tarjeta (no retoca su contenido: los tres canales
# por igual). La luz viene de arriba a la izquierda y la billetera está en la
# zona oscura: factor 0,89 en la esquina de arriba a la izquierda y 0,77 en la
# de abajo a la derecha, para que no parezca iluminada por su cuenta.
LUZ_TARJETA = (0.89, 0.77)
# grosor de la tarjeta: filo de luz de 1 px en los bordes que miran a la luz
# (BGR, opacidad) y oclusión corta y densa en los de abajo y la derecha (px, opacidad)
# (el borde izquierdo, donde la tarjeta es casi tan oscura como el cuero, lleva
# un poco más para que se despegue)
FILO_TARJETA = ((0xEC, 0xE3, 0xBF), 0.38)
FILO_IZQUIERDA = 0.53
OCLUSION_TARJETA = (4, 0.5)
# la tarjeta sobre la billetera: un poco más ancha que el verde (margen a cada
# lado), subida unos px y con un giro leve, como dejada a mano
TARJETA_MARGEN = 9
TARJETA_SUBIR = 10
TARJETA_GIRO = -2.5
SOMBRA_TARJETA = [(6, 8, 7.0, 0.62), (1.5, 2.0, 1.6, 0.55)]  # dx, dy, desenfoque, opacidad
AMARILLO = np.array([0x1F, 0xE0, 0xF4], np.float32)  # BGR del arco del logo, #F4E01F

# Medidas en px de la escena ya llevada a su tamaño final. La escena de la
# historia es la misma foto extendida hacia arriba y abajo (todo baja 289 px).
FORMATOS = {
    'post': {
        'escena': 'escena-post.jpg', 'tam': (1080, 1350),
        'tapa': [[776, 708], [784, 650], [854, 532], [912, 537], [954, 606], [954, 772], [846, 766]],
        'donante': (110, -40),
        'marcador': (648, 300, 1000, 690),
        'cartera': (636, 840, 1056, 1168),
        'libreta': (0, 380, 650, 1270),
        'lentes': [(184, 818, 95, 83, -3), (468, 852, 111, 86, 6)],
        'circulo': (462, 867, 95, 65, 0),  # centro x, centro y, radio x, radio y, giro
        # guía del tramo de arriba del círculo (en la sombra del aro): el trazo
        # real se busca a ±9 px de esta línea
        'arco': [(380, 816), (395, 810), (410, 806), (430, 805), (460, 807),
                 (490, 813), (510, 820), (530, 830), (548, 842)],
    },
    'historia': {
        'escena': 'escena-historia.jpg', 'tam': (1080, 1920),
        'tapa': [[776, 997], [784, 939], [854, 821], [912, 826], [954, 895], [954, 1061], [846, 1055]],
        'donante': (110, -40),
        'marcador': (648, 589, 1000, 979),
        'cartera': (636, 1128, 1056, 1462),
        'libreta': (0, 668, 650, 1560),
        'lentes': [(182, 1108, 95, 84, -3), (468, 1141, 111, 86, 6)],
        'circulo': (462, 1156, 95, 65, 0),
        'arco': [(380, 1105), (395, 1099), (410, 1095), (430, 1094), (460, 1096),
                 (490, 1102), (510, 1109), (530, 1119), (548, 1131)],
    },
}

DESENFOQUE = 3.2   # sigma del papel fuera de los cristales
REFLEJO = 0.07     # reflejo del vidrio
GAMMA_CUERO = 0.8
FILO_MARCADOR = 1.8  # luz de borde del cuerpo negro del marcador
FILO_CUERO = 0.6


def lab_de(img):
    return cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)


# ---------------------------------------------------------------- 1. tarjeta
def mascara_verde(img):
    b, g, r = [c.astype(np.float32) for c in cv2.split(img)]
    verdor = g - np.maximum(r, b)
    duro = (np.clip((verdor - 25) / 45.0, 0, 1) > 0.5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(duro)
    if n < 2:
        raise SystemExit('no hay marcador verde en la escena')
    k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    zona = (lab == k).astype(np.uint8)
    return cv2.morphologyEx(zona, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))


def esquinas(zona):
    cs, _ = cv2.findContours(zona, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    hull = cv2.convexHull(max(cs, key=cv2.contourArea))
    peri = cv2.arcLength(hull, True)
    ap = None
    for eps in (0.01, 0.015, 0.02, 0.03, 0.04, 0.05):
        ap = cv2.approxPolyDP(hull, eps * peri, True)
        if len(ap) == 4:
            break
    if ap is None or len(ap) != 4:
        ap = cv2.boxPoints(cv2.minAreaRect(hull)).reshape(-1, 1, 2)
    p = ap.reshape(4, 2).astype(np.float32)
    s = p.sum(1)
    d = np.diff(p, axis=1).ravel()
    return np.array([p[np.argmin(s)], p[np.argmin(d)], p[np.argmax(s)], p[np.argmax(d)]], np.float32)


def rellenar_verde(img, zona):
    """El verde de croma se rellena con el cuero de alrededor: la tarjeta lo tapa,
    pero así no asoma nada en sus esquinas redondeadas."""
    m = cv2.dilate(zona, np.ones((7, 7), np.uint8)) * 255
    return cv2.inpaint(np.clip(img, 0, 255).astype(np.uint8), m, 7, cv2.INPAINT_TELEA).astype(np.float32)


def recortar_tarjeta(jpg):
    """La imagen oficial viene sobre fondo blanco: se separa solo el fondo (el
    blanco unido al borde de la imagen; el blanco del logo y de VISA no se
    toca) y se recorta al tamaño de la tarjeta. El contenido queda tal cual."""
    mn, mx = jpg.min(-1).astype(int), jpg.max(-1).astype(int)
    blanco = ((mn > 225) & (mx - mn < 20)).astype(np.uint8)
    n, lab = cv2.connectedComponents(blanco, connectivity=4)
    del_borde = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fondo = np.isin(lab, list(del_borde)) & (blanco > 0)
    if fondo.mean() < 0.01:
        raise SystemExit('la imagen de la tarjeta no trae el fondo blanco esperado')
    m = cv2.erode((~fondo).astype(np.uint8), np.ones((3, 3), np.uint8))  # sin el filo blanco
    ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    al = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.6)[y0:y1, x0:x1]
    return np.dstack([jpg[y0:y1, x0:x1], np.clip(al * 255, 0, 255).astype(np.uint8)])


def tarjeta_completa(img, zona, q):
    H, W = img.shape[:2]
    t = recortar_tarjeta(cv2.imread(os.path.join(DIR, 'tarjeta-vale-general.jpg')))
    th, tw = t.shape[:2]
    ancho = max(np.linalg.norm(q[1] - q[0]), np.linalg.norm(q[2] - q[3])) + 2 * TARJETA_MARGEN
    escala = float(ancho / tw)
    if escala > 1.0:
        raise SystemExit('la tarjeta quedaría agrandada (escala %.3f)' % escala)
    tw2, th2 = int(round(tw * escala)), int(round(th * escala))
    chica = cv2.resize(t, (tw2, th2), interpolation=cv2.INTER_AREA).astype(np.float32)
    # luz: degradado diagonal parejo en los tres canales
    yy, xx = np.mgrid[0:th2, 0:tw2].astype(np.float32)
    d = (xx / max(1, tw2 - 1) + yy / max(1, th2 - 1)) / 2
    chica[..., :3] *= (LUZ_TARJETA[0] + (LUZ_TARJETA[1] - LUZ_TARJETA[0]) * d)[..., None]
    # filo: el borde de 1 px de la tarjeta cuya normal mira hacia la luz
    al0 = chica[..., 3] / 255.0
    borde = al0 - cv2.erode(al0, np.ones((3, 3), np.uint8))
    gx = cv2.Sobel(al0, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(al0, cv2.CV_32F, 0, 1, ksize=3)
    hacia_luz = np.clip((gx + gy) / (np.hypot(gx, gy) + 1e-6), 0, 1)
    izquierda = np.clip(gx / (np.hypot(gx, gy) + 1e-6), 0, 1)
    color, op = FILO_TARJETA
    filo_local = (borde * hacia_luz * (op + (FILO_IZQUIERDA - op) * izquierda)).astype(np.float32)
    ang = float(np.degrees(np.arctan2(q[1][1] - q[0][1], q[1][0] - q[0][0]))) + TARJETA_GIRO
    a = np.radians(ang)
    cx = float(q[:, 0].mean())
    arriba = float((q[0][1] + q[1][1]) / 2) - TARJETA_SUBIR
    centro = np.array([cx, arriba]) + np.array([-np.sin(a), np.cos(a)]) * th2 / 2
    M = cv2.getRotationMatrix2D((tw2 / 2, th2 / 2), -ang, 1.0)
    M[:, 2] += centro - np.array([tw2 / 2, th2 / 2])
    capa = cv2.warpAffine(chica, M, (W, H), flags=cv2.INTER_LINEAR,
                          borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    filo_capa = cv2.warpAffine(filo_local, M, (W, H), flags=cv2.INTER_LINEAR)
    al = capa[..., 3] / 255.0
    sin_tapar = float(((zona > 0) & (al < 0.5)).sum() / max(1, zona.sum()))
    if sin_tapar > 0.03:
        raise SystemExit('la tarjeta no tapa el verde (%.1f %% sin tapar)' % (sin_tapar * 100))
    # sombras sobre el cuero, hacia abajo a la derecha
    out = img.copy()
    for dx, dy, sig, op in SOMBRA_TARJETA:
        sm = cv2.warpAffine(al.astype(np.float32), np.float32([[1, 0, dx], [0, 1, dy]]), (W, H))
        out = out * (1 - op * cv2.GaussianBlur(sm, (0, 0), sig))[..., None]
    # oclusión pegada a los bordes de abajo y de la derecha
    px, op = OCLUSION_TARJETA
    oc = np.zeros_like(al, np.float32)
    for k in range(1, px + 1):
        oc = np.maximum(oc, cv2.warpAffine(al.astype(np.float32), np.float32([[1, 0, k], [0, 1, k]]), (W, H)))
    out = out * (1 - op * cv2.GaussianBlur(oc, (0, 0), 0.8))[..., None]
    out = out * (1 - al[..., None]) + capa[..., :3] * al[..., None]
    filo = np.clip(filo_capa, 0, 1)[..., None]
    out = out * (1 - filo) + np.array(color, np.float32) * filo
    esq = cv2.transform(np.float32([[[0, 0]], [[tw2, 0]], [[tw2, th2]], [[0, th2]]]), M).reshape(4, 2)
    info = {'escala': round(escala, 3), 'giro': round(ang, 2), 'sin_tapar': round(sin_tapar, 4),
            'esquinas': [[round(float(x), 1), round(float(y), 1)] for x, y in esq]}
    return out, info


# ---------------------------------------------------------------- 2. retoques
def quitar_tapa(img, poligono, donante):
    H, W = img.shape[:2]
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.int32(poligono)], 1)
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    base = cv2.inpaint(np.clip(img, 0, 255).astype(np.uint8), m, 12, cv2.INPAINT_TELEA).astype(np.float32)
    base = cv2.GaussianBlur(base, (0, 0), 3) * m[..., None] + base * (1 - m[..., None])
    dx, dy = donante
    ys, xs = np.nonzero(m)
    if xs.max() + dx >= W or xs.min() + dx < 0 or ys.max() + dy >= H or ys.min() + dy < 0:
        raise SystemExit('el parche de piedra para tapar la tapa se sale de la imagen')
    don = np.roll(np.roll(img, -dy, axis=0), -dx, axis=1)
    rell = base + (don - cv2.GaussianBlur(don, (0, 0), 5))  # grano de la piedra vecina
    a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.5)[..., None]
    return img * (1 - a) + rell * a


def rampa(y, paradas):
    xs = np.array([p[0] for p in paradas])
    return np.stack([np.interp(y, xs, [p[1][c] for p in paradas]) for c in range(3)], -1)


# BGR, por luz relativa (0,5 = la luz media del marcador)
NEGRO_MATE = [(0.10, (7, 7, 8)), (0.35, (13, 14, 16)), (0.50, (20, 21, 24)), (0.62, (34, 35, 38)),
              (0.78, (78, 78, 80)), (0.95, (150, 150, 152))]
AMARILLO_MARCADOR = [(0.10, (3, 30, 46)), (0.28, (5, 82, 118)), (0.42, (10, 150, 196)),
                     (0.52, (31, 224, 244)), (0.70, (110, 240, 252)), (0.92, (200, 250, 254))]
# tramos amarillos, en fracción del largo desde la punta: la punta de fieltro,
# un anillo en el escalón junto a la punta y la banda del extremo
DETALLES = [(0.0, 0.043), (0.137, 0.172), (0.942, 1.01)]


def marcador_negro(img, caja):
    """Cuerpo negro mate; en amarillo de marca solo los DETALLES. En la sombra
    el amarillo se va a ámbar, no a verde oliva."""
    H, W = img.shape[:2]
    x0, y0, x1, y1 = caja
    L = lab_de(img)[..., 0]
    zona = np.zeros((H, W), np.uint8)
    zona[y0:y1, x0:x1] = 1
    n, et, st, _ = cv2.connectedComponentsWithStats(((L > 45) & (zona > 0)).astype(np.uint8))
    if n < 2:
        raise SystemExit('no encontré el marcador')
    mk = (et == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    mk = cv2.morphologyEx(mk, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    ys, xs = np.nonzero(mk)
    pts = np.column_stack([xs, ys]).astype(np.float32)
    m = pts.mean(0)
    w, v = np.linalg.eigh(np.cov((pts - m).T))
    eje = v[:, np.argmax(w)]
    t = (pts - m) @ eje
    if pts[np.argmin(t), 1] < pts[np.argmax(t), 1]:   # la punta es el extremo de abajo
        eje, t = -eje, -t
    largo = t.max() - t.min()
    if not 380 < largo < 480:
        raise SystemExit('el marcador mide %.0f px: revisar "marcador" en FORMATOS' % largo)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    s = ((xx - m[0]) * eje[0] + (yy - m[1]) * eje[1] - t.min()) / largo
    amar = np.zeros((H, W), np.float32)
    for a0, a1 in DETALLES:
        amar = np.maximum(amar, ((s >= a0) & (s < a1)).astype(np.float32))
    amar = cv2.GaussianBlur(amar, (0, 0), 0.9)[..., None]
    y = np.clip(L / 255.0 / np.median(L[mk > 0] / 255.0) * 0.5, 0, 1)
    obj = rampa(y, NEGRO_MATE) * (1 - amar) + rampa(y, AMARILLO_MARCADOR) * amar
    # filo de luz en el borde de arriba del cuerpo negro (el lado de la luz), para
    # que no se pierda sobre la piedra
    normal = np.array([eje[1], -eje[0]], np.float32)
    if normal[1] > 0:
        normal = -normal
    M = np.float32([[1, 0, -normal[0] * 3], [0, 1, -normal[1] * 3]])
    hacia_luz = cv2.warpAffine(mk, M, (W, H), flags=cv2.INTER_NEAREST)
    filo = cv2.GaussianBlur((mk & (1 - hacia_luz)).astype(np.float32), (0, 0), 1.2)
    obj = obj + (filo[..., None] * (1 - amar) * np.array([34, 34, 36], np.float32) * FILO_MARCADOR)
    a = cv2.GaussianBlur(mk.astype(np.float32), (0, 0), 1.0)[..., None]
    out = img * (1 - a) + obj * a
    # el borde mezclado con el dorado viejo daba un filo café: se deja neutro
    borde = cv2.dilate(mk, np.ones((5, 5), np.uint8)) & (1 - cv2.erode(mk, np.ones((3, 3), np.uint8)))
    borde = cv2.GaussianBlur(borde.astype(np.float32), (0, 0), 1.0)[..., None] * (1 - amar)
    gris = out.mean(-1, keepdims=True) * np.array([1.0, 0.99, 0.97], np.float32)
    return out * (1 - borde) + gris * borde


def cuero(img, caja, q):
    H, W = img.shape[:2]
    x0, y0, x1, y1 = caja
    L = lab_de(img)[..., 0]
    zona = np.zeros((H, W), np.uint8)
    zona[y0:y1, x0:x1] = 1
    tj = np.zeros((H, W), np.uint8)
    cv2.fillPoly(tj, [np.int32(np.round(q))], 1)
    tj = cv2.dilate(tj, np.ones((7, 7), np.uint8))
    osc = ((L < 9) & (zona > 0)).astype(np.uint8)
    osc = cv2.morphologyEx(osc, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    n, et, st, _ = cv2.connectedComponentsWithStats(osc)
    cart = (et == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    cs, _ = cv2.findContours(cart, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cart = np.zeros_like(cart)
    cv2.drawContours(cart, cs, -1, 1, -1)
    piel = cart * (1 - tj)
    lev = 255.0 * np.power(np.clip(img, 0, 255) / 255.0, GAMMA_CUERO)
    a = cv2.GaussianBlur(piel.astype(np.float32), (0, 0), 2.0)[..., None]
    img = img * (1 - a) + lev * a
    # filo de luz cálida arriba y a la izquierda (de donde viene la luz)
    sh = np.zeros_like(cart)
    sh[3:, 3:] = cart[:-3, :-3]
    filo = cv2.GaussianBlur((cart & (1 - sh)).astype(np.float32) * (1 - tj), (0, 0), 1.0)
    return img + filo[..., None] * np.array([38, 50, 58], np.float32) * FILO_CUERO  # BGR #3A3226


# ---------------------------------------------------------------- 3. círculo
PESO_TINTA = np.array([0.35, 1.0, 1.6], np.float32)  # L, a, b: manda el color, no la luz


def elipse_norm(H, W, cx, cy, rx, ry, ang):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t = np.radians(ang)
    c, s = np.cos(t), np.sin(t)
    X = ((xx - cx) * c + (yy - cy) * s) / rx
    Y = (-(xx - cx) * s + (yy - cy) * c) / ry
    return np.sqrt(X * X + Y * Y)


def trazar_arco(lab, guia, x0, x1):
    """Sigue el trazo del tramo de arriba (en sombra) columna por columna: en cada
    x, el punto más cálido y oscuro a ±9 px de la guía. Devuelve un arco suave."""
    L, B = lab[..., 0], lab[..., 2]
    g = np.array(guia, np.float32)
    xs, ys, pes = [], [], []
    for x in range(x0, x1 + 1):
        yg = np.interp(x, g[:, 0], g[:, 1])
        yy = np.arange(int(yg) - 9, int(yg) + 10)
        cL, cB = L[yy, x], B[yy, x]
        sc = (cB - np.median(cB)) + 0.25 * (np.median(cL) - cL)
        sc[cL < 25] = -99   # la varilla negra tapa el papel
        i = int(np.argmax(sc))
        xs.append(x)
        ys.append(float(yy[i]))
        pes.append(max(0.0, float(sc[i])))
    xs = np.array(xs, np.float32)
    u = (xs - xs.mean()) / (xs.std() + 1e-6)
    p = np.polyfit(u, np.array(ys), 4, w=np.sqrt(np.array(pes) + 1e-3))
    ajuste = np.polyval(p, u).astype(np.float32)
    # debe seguir al trazo donde se ve bien y no irse lejos de la guía en las puntas
    seguro = np.array(pes) > 8
    if seguro.sum() < 40 or np.median(np.abs(ajuste - np.array(ys))[seguro]) > 2.5 \
            or np.abs(ajuste - np.interp(xs, g[:, 0], g[:, 1])).max() > 12:
        raise SystemExit('no pude seguir el tramo de arriba del círculo: revisar "arco" en FORMATOS')
    return xs, ajuste


def trazo(H, W, xs, ys, ancho, entrada=14):
    """Trazo de marcador de ancho fijo que entra y sale afinándose (4x supermuestreo)."""
    n = len(xs)
    k = np.arange(n, dtype=np.float32)
    w = ancho / 2 * np.clip(np.minimum(k / entrada, (n - 1 - k) / entrada), 0, 1) ** 0.7
    dx, dy = np.gradient(xs), np.gradient(ys)
    l = np.hypot(dx, dy)
    dx, dy = dx / l, dy / l
    SS = 4
    capa = np.zeros((H * SS, W * SS), np.uint8)
    A = np.stack([xs - dy * w, ys + dx * w], 1)
    Bp = np.stack([xs + dy * w, ys - dx * w], 1)
    for i in range(n - 1):
        q = np.array([A[i], A[i + 1], Bp[i + 1], Bp[i]]) * SS
        cv2.fillConvexPoly(capa, np.round(q).astype(np.int32), 255, lineType=cv2.LINE_AA)
    return cv2.resize(capa.astype(np.float32) / 255, (W, H), interpolation=cv2.INTER_AREA)


def circulo_amarillo(img, circulo, lente, guia, lo=0.10, hi=0.45, umbral=7.0, sombra=0.3,
                     grosor=0.7, piso=0.7):
    """Pasa el círculo de marcador dorado de la escena al amarillo del logo.

    Cada píxel se ve como papel + una parte de tinta: se proyecta su diferencia
    con el papel (mediana local) sobre la dirección de color de la tinta. La letra
    azul y los renglones grises apuntan a otro lado y quedan fuera; los restos
    débiles de tinta dorada vuelven a papel (si no, queda un "fantasma" oliva)."""
    H, W = img.shape[:2]
    u8 = np.clip(img, 0, 255).astype(np.uint8)
    lab8 = cv2.cvtColor(u8, cv2.COLOR_BGR2LAB)
    lab = lab8.astype(np.float32)
    fondo = np.stack([cv2.medianBlur(lab8[..., i], 25) for i in range(3)], -1).astype(np.float32)
    r = elipse_norm(H, W, *circulo)
    en_lente = elipse_norm(H, W, *lente)
    dentro = (en_lente < 0.97) & (r > 0.6) & (r < 1.35)
    crudo = lab - fondo
    d = crudo * PESO_TINTA
    yy = np.mgrid[0:H, 0:W][0]
    fuerte = dentro & (yy > circulo[1] + 20) & (crudo[..., 2] > 12) & (lab[..., 0] > 105)
    if fuerte.sum() < 200:
        raise SystemExit('no encontré el círculo de marcador: revisar "circulo" en FORMATOS')
    v = np.median(d[fuerte], 0)
    alfa = (d @ v) / float(v @ v)
    resto = np.linalg.norm(d - alfa[..., None] * v, axis=-1)
    ok = np.clip((umbral * 1.6 - resto) / (umbral * 0.6), 0, 1) * dentro * (lab[..., 0] > 70)
    a = np.clip((alfa - lo) / (hi - lo), 0, 1) * ok * np.clip((crudo[..., 2] - 2.5) / 4.0, 0, 1)
    # islas chicas fuera (renglones de tono cálido): el círculo es un trazo grande
    n, et, st, _ = cv2.connectedComponentsWithStats((a > 0.25).astype(np.uint8))
    grande = np.isin(et, 1 + np.nonzero(st[1:, cv2.CC_STAT_AREA] >= 35)[0]).astype(np.uint8)
    a = a * cv2.GaussianBlur(cv2.dilate(grande, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1)
    a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 0.6)
    if (a > 0.5).sum() < 900:  # el trazo completo da unos 1450-1600
        raise SystemExit('el círculo de marcador salió incompleto: revisar "circulo" en FORMATOS')
    # un poco más grueso, solo sobre papel
    papel = (lab[..., 0] > 140).astype(np.float32) * dentro
    a = np.maximum(a, grosor * cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))) * papel)
    fondo_bgr = cv2.cvtColor(np.clip(fondo, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
    fantasma = np.clip(alfa / lo, 0, 1) * ok * (1 - np.clip(a * 3, 0, 1))
    fantasma = cv2.GaussianBlur(fantasma.astype(np.float32), (0, 0), 0.6)
    base = img * (1 - fantasma[..., None]) + fondo_bgr * fantasma[..., None]
    # el tramo de arriba, en la sombra del aro, se repasa sobre su trazo real
    xs, ys = trazar_arco(lab, guia, int(guia[0][0]) + 12, int(guia[-1][0]) - 4)
    arco = trazo(H, W, xs, ys, 6.0) * (lab[..., 0] > 28) * (en_lente < 0.99)
    a = np.maximum(a, arco)
    gris = cv2.GaussianBlur(cv2.cvtColor(np.clip(base, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)
                            .astype(np.float32), (0, 0), 6)
    ref = np.percentile(gris[dentro & (lab[..., 0] > 140)], 92)
    luz = np.clip(1 - sombra * (1 - gris / ref), piso, 1.02)
    luz = np.where(arco > 0.01, np.clip(gris / ref * 1.25, piso, 1.0), luz)[..., None]
    # en la sombra el amarillo se va a ámbar, no a verde oliva
    nueva = AMARILLO * luz ** np.array([1.9, 1.25, 0.85], np.float32)
    textura = (lab[..., 0] - cv2.GaussianBlur(lab[..., 0], (0, 0), 1.5))[..., None] * 0.45
    textura = textura * (1 - (arco > 0.01))[..., None]
    return base * (1 - a[..., None]) + (nueva + textura) * a[..., None]


# ---------------------------------------------------------------- 4. lente
def truco_del_lente(img, libreta, lentes):
    H, W = img.shape[:2]
    x0, y0, x1, y1 = libreta
    lab = lab_de(img)
    L, A, Bc = lab[..., 0], lab[..., 1], lab[..., 2]
    # papel = zona clara grande, con sus huecos (la letra) rellenos
    n, et, st, _ = cv2.connectedComponentsWithStats((L > 150).astype(np.uint8))
    papel = (et == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    cs, _ = cv2.findContours(papel, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    papel = np.zeros_like(papel)
    cv2.drawContours(papel, cs, -1, 1, -1)
    papel = cv2.erode(papel, np.ones((5, 5), np.uint8))
    # montura: acetato negro neutro y sus brillos (la tinta es azul: no entra)
    nucleo = (L < 40).astype(np.uint8)
    n2, et2, st2, _ = cv2.connectedComponentsWithStats(nucleo)
    grande = np.zeros_like(nucleo)
    for i in range(1, n2):
        if st2[i, cv2.CC_STAT_AREA] > 400:
            grande[et2 == i] = 1
    cerca = cv2.dilate(grande, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    brillo = ((L < 125) & (Bc >= 127.5) & (A <= 131)).astype(np.uint8)
    grueso = cv2.morphologyEx(grande | (cerca & brillo), cv2.MORPH_CLOSE,
                              cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    grueso = cv2.dilate(grueso, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    zona = np.zeros((H, W), np.uint8)
    zona[y0:y1, x0:x1] = 1
    m = (papel & zona & (1 - grueso)).astype(np.float32)
    rampa = np.clip((np.arange(H, dtype=np.float32) - y0) / 45.0, 0, 1)[:, None]
    num = cv2.GaussianBlur(img * m[..., None], (0, 0), DESENFOQUE)
    den = cv2.GaussianBlur(m, (0, 0), DESENFOQUE)[..., None]
    borroso = num / np.maximum(den, 1e-3)
    cristal = np.zeros((H, W), np.uint8)
    for cx, cy, rx, ry, ang in lentes:
        cv2.ellipse(cristal, (int(cx), int(cy)), (int(rx), int(ry)), ang, 0, 360, 1, -1)
    cristal = cv2.GaussianBlur(cristal.astype(np.float32), (0, 0), 2.5)
    w = cv2.GaussianBlur(m, (0, 0), 1.5) * (1 - cristal) * rampa
    out = img * (1 - w[..., None]) + borroso * w[..., None]
    # reflejo del vidrio: banda diagonal clara dentro de cada cristal
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    banda = np.zeros((H, W), np.float32)
    for cx, cy, rx, ry, ang in lentes:
        un = np.zeros((H, W), np.uint8)
        cv2.ellipse(un, (int(cx), int(cy)), (int(rx), int(ry)), ang, 0, 360, 1, -1)
        px, py = cx - rx * 0.30, cy - ry * 0.30
        d = (xx - px) * np.sin(np.radians(40)) + (yy - py) * np.cos(np.radians(40))
        banda += un * (np.exp(-(d / (rx * 0.16)) ** 2) + 0.5 * np.exp(-((d - rx * 0.42) / (rx * 0.07)) ** 2))
    banda = cv2.GaussianBlur(banda, (0, 0), 2.0)
    return out + (255 - out) * (REFLEJO * banda)[..., None]


def main():
    if len(sys.argv) != 3 or sys.argv[1] not in FORMATOS:
        raise SystemExit('uso: vale-general-foto.py post|historia SALIDA.png')
    f = FORMATOS[sys.argv[1]]
    W, H = f['tam']
    escena = cv2.imread(os.path.join(DIR, f['escena']), cv2.IMREAD_COLOR)
    if escena is None:
        raise SystemExit('falta ' + f['escena'])
    if escena.shape[1] != W or escena.shape[0] != H:
        escena = cv2.resize(escena, (W, H), interpolation=cv2.INTER_AREA)
    zona = mascara_verde(escena)
    q = esquinas(zona)
    img = rellenar_verde(escena.astype(np.float32), zona)
    img = quitar_tapa(img, f['tapa'], f['donante'])
    img = marcador_negro(img, f['marcador'])
    img = cuero(img, f['cartera'], q)
    img, info = tarjeta_completa(img, zona, q)
    img = circulo_amarillo(img, f['circulo'], f['lentes'][1], f['arco'])
    img = truco_del_lente(img, f['libreta'], f['lentes'])
    cv2.imwrite(sys.argv[2], np.clip(img, 0, 255).astype(np.uint8))
    print(json.dumps(info))


if __name__ == '__main__':
    main()
