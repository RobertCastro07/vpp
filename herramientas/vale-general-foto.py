#!/usr/bin/env python3
"""Visual Point Panamá — vale-general-foto.py

Arma la foto de la pieza "Tu Vale General no es solo para el súper." a partir
de la escena generada con IA (con una tarjeta verde de croma en la billetera):

  1. pone la tarjeta REAL de Vale General sobre el verde: solo su franja de
     arriba (estrella, logo y VISA); el bolsillo tapa el chip y los datos de
     muestra. No se agranda (escala <= 1) y sus colores no se tocan: un factor
     parejo de 0,97 y una sombra de contacto aparte;
  2. retoques: quita la tapa del marcador, pasa el marcador a dorado champaña y
     levanta las sombras de la billetera (grano del cuero + filo de luz cálida),
     sin tocar la tarjeta;
  3. el truco del lente: la lista se ve borrosa (como sin lentes) y nítida solo a
     través de los cristales, con un reflejo suave en el vidrio;
  4. estampa el logo real de B&A Eyewear en el cristal izquierdo, como la
     impresión de fábrica de un aro nuevo.

uso: python3 herramientas/vale-general-foto.py post|historia SALIDA.png
Necesita opencv y numpy (pip install opencv-python-headless numpy).
Imprime un JSON con las medidas de la tarjeta; se niega a seguir si asomarían
los datos de muestra o si la tarjeta quedaría agrandada.
"""
import json
import os
import sys

import cv2
import numpy as np

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vale-general')

# Zonas de la tarjeta oficial (fracción del alto): el chip termina en 0,496 y la
# primera línea de datos de muestra empieza en 0,555.
CHIP_ABAJO = 0.496
DATOS_ARRIBA = 0.555
FACTOR_TARJETA = 0.97  # parejo; entre 0,95 y 1,0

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
        'logo_ba': (197, 874, 82, -5),  # centro x, centro y, ancho, giro
    },
    'historia': {
        'escena': 'escena-historia.jpg', 'tam': (1080, 1920),
        'tapa': [[776, 997], [784, 939], [854, 821], [912, 826], [954, 895], [954, 1061], [846, 1055]],
        'donante': (110, -40),
        'marcador': (648, 589, 1000, 979),
        'cartera': (636, 1128, 1056, 1462),
        'libreta': (0, 668, 650, 1560),
        'lentes': [(182, 1108, 95, 84, -3), (468, 1141, 111, 86, 6)],
        'logo_ba': (195, 1163, 82, -5),
    },
}

DESENFOQUE = 3.2   # sigma del papel fuera de los cristales
REFLEJO = 0.07     # reflejo del vidrio
GAMMA_CUERO = 0.8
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


def poner_tarjeta(escena, W, H):
    tarjeta = cv2.imread(os.path.join(DIR, 'tarjeta-vale-general.png'), cv2.IMREAD_UNCHANGED)
    th, tw = tarjeta.shape[:2]
    if tarjeta.shape[2] == 3:
        tarjeta = np.dstack([tarjeta, np.full((th, tw), 255, np.uint8)])
    zona = mascara_verde(escena)
    q = esquinas(zona)
    arriba = float(np.linalg.norm(q[1] - q[0]))
    lado = float((np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2)
    visible = (lado / arriba) * (tw / th)
    escala = arriba / tw
    info = {'quad': q.round(1).tolist(), 'visible': round(visible, 3), 'escala': round(escala, 3),
            'datos_desde': DATOS_ARRIBA, 'chip_hasta': CHIP_ABAJO}
    if visible > DATOS_ARRIBA - 0.02:
        raise SystemExit('se verían los datos de muestra de la tarjeta (visible %.3f)' % visible)
    if escala > 1.0:
        raise SystemExit('la tarjeta quedaría agrandada (escala %.3f)' % escala)

    src = np.float32([[0, 0], [tw, 0], [tw, visible * th], [0, visible * th]])
    M = cv2.getPerspectiveTransform(src, q)
    capa = cv2.warpPerspective(tarjeta, M, (W, H), flags=cv2.INTER_AREA,
                               borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    dentro = np.zeros((H, W), np.uint8)
    cv2.fillConvexPoly(dentro, q.astype(np.int32), 1)
    ver = cv2.GaussianBlur((cv2.dilate(zona, np.ones((5, 5), np.uint8)) & dentro).astype(np.float32), (3, 3), 0)
    a = (capa[..., 3:4].astype(np.float32) / 255.0) * ver[..., None]
    rgb = capa[..., :3].astype(np.float32) * FACTOR_TARJETA
    # sombra de contacto junto a la ranura (borde inferior del cuadrilátero)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    p3, p2 = q[3], q[2]
    nrm = np.array([-(p2[1] - p3[1]), p2[0] - p3[0]], np.float32)
    nrm /= np.linalg.norm(nrm)
    dist = np.abs((xx - p3[0]) * nrm[0] + (yy - p3[1]) * nrm[1])
    rgb = rgb * (1 - 0.30 * np.exp(-dist / max(lado * 0.10, 4)))[..., None]
    # quitar el verde que se cuela en los bordes
    b, g, r = cv2.split(escena.astype(np.float32))
    cerca = cv2.dilate(zona, np.ones((9, 9), np.uint8)).astype(bool)
    limpia = cv2.merge([b, np.where(cerca, np.minimum(g, np.maximum(r, b) * 1.02), g), r])
    return limpia * (1 - a) + rgb * a, q, info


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


def marcador_dorado(img, caja):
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
    y = L / 255.0
    paradas = [(0.10, (14, 26, 44)), (0.30, (46, 84, 130)), (0.50, (92, 149, 184)),
               (0.68, (128, 184, 212)), (0.88, (190, 224, 242))]  # BGR, dorado champaña
    xs = np.array([p[0] for p in paradas])
    obj = np.stack([np.interp(y, xs, [p[1][c] for p in paradas]) for c in range(3)], -1)
    a = cv2.GaussianBlur(mk.astype(np.float32), (0, 0), 1.0)[..., None]
    return img * (1 - a) + obj * a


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


# ---------------------------------------------------------------- 3. lente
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


# ---------------------------------------------------------------- 4. B&A
def logo_ba(img, cx, cy, ancho, giro):
    H, W = img.shape[:2]
    im = np.clip(img, 0, 255) / 255.0
    lg = cv2.imread(os.path.join(DIR, 'logo-ba.png'), cv2.IMREAD_UNCHANGED)[..., 3].astype(np.float32) / 255
    h, w = lg.shape
    alto = ancho * h / w
    t = np.radians(giro)
    c, s = np.cos(t), np.sin(t)
    dst = np.float32([[cx + x * c - y * s, cy + x * s + y * c]
                      for x, y in [(-ancho / 2, -alto / 2), (ancho / 2, -alto / 2), (ancho / 2, alto / 2), (-ancho / 2, alto / 2)]])
    SS = 4
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), dst * SS)
    big = cv2.warpPerspective(lg, M, (W * SS, H * SS), flags=cv2.INTER_AREA)
    a = cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA)
    er = cv2.erode(big, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (SS + 1, SS + 1)))
    borde = cv2.resize(np.clip(big - er, 0, 1), (W, H), interpolation=cv2.INTER_AREA)
    y0, y1 = dst[:, 1].min(), dst[:, 1].max()
    x0, x1 = dst[:, 0].min(), dst[:, 0].max()
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    tt = np.clip((yy - y0) / max(1, y1 - y0), 0, 1)[..., None]
    uu = np.clip((xx - x0) / max(1, x1 - x0), 0, 1)[..., None]
    claro = np.array([126, 196, 222], np.float32) / 255   # BGR #DEC47E
    medio = np.array([82, 156, 194], np.float32) / 255    # #C29C52 (el dorado del logo B&A)
    oscuro = np.array([52, 116, 150], np.float32) / 255   # #967434
    oro = np.where(tt < 0.45, claro + (medio - claro) * (tt / 0.45), medio + (oscuro - medio) * ((tt - 0.45) / 0.55))
    oro = oro * (0.9 + 0.14 * uu)
    L = cv2.cvtColor((im * 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    brillo = np.clip((cv2.GaussianBlur(L, (0, 0), 1.2) - 0.04) * 2.2, 0, 1)[..., None]
    oro = 1 - (1 - oro) * (1 - 0.1 * brillo)
    oro = oro * (1 - 0.28 * borde[..., None]) * 0.9   # un poco apagado: impreso en el vidrio
    a = a * 0.9
    return (im * (1 - a[..., None]) + oro * a[..., None]) * 255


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
    img, q, info = poner_tarjeta(escena, W, H)
    img = quitar_tapa(img, f['tapa'], f['donante'])
    img = marcador_dorado(img, f['marcador'])
    img = cuero(img, f['cartera'], q)
    img = truco_del_lente(img, f['libreta'], f['lentes'])
    img = logo_ba(img, *f['logo_ba'])
    cv2.imwrite(sys.argv[2], np.clip(img, 0, 255).astype(np.uint8))
    print(json.dumps(info))


if __name__ == '__main__':
    main()
